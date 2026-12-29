from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.concurrency import run_in_threadpool

from bill_splitter_api.config import Settings, get_settings
from bill_splitter_api.db import SessionDep

from .models import RefreshToken, User
from .schemas import LoginRequest, ProfileUpdate, SignupRequest, UserOut
from .security import (
    create_access_token,
    hash_password,
    hash_refresh_token,
    new_refresh_token,
    read_access_token,
    verify_password,
)

router = APIRouter(prefix="/api", tags=["accounts"])

SettingsDep = Annotated[Settings, Depends(get_settings)]

ACCESS_COOKIE = "access_token"
ACCESS_COOKIE_PATH = "/api"
REFRESH_COOKIE = "refresh_token"
# The refresh token is only sent to the auth endpoints, not with every API call.
REFRESH_COOKIE_PATH = "/api/auth"


def _unauthorized(detail: str) -> HTTPException:
    return HTTPException(status.HTTP_401_UNAUTHORIZED, detail)


async def get_current_user(request: Request, session: SessionDep, settings: SettingsDep) -> User:
    token = request.cookies.get(ACCESS_COOKIE)
    user_id = read_access_token(token, settings.jwt_secret.get_secret_value()) if token else None
    user = await session.get(User, user_id) if user_id else None
    if user is None:
        raise _unauthorized("Sign in to continue.")
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


async def _start_session(
    session: AsyncSession, user: User, settings: Settings, response: Response
) -> None:
    """Saves a refresh token for this device and sets both login cookies (httpOnly, so page
    scripts can never read them)."""
    now = datetime.now(UTC)
    refresh_token = new_refresh_token()
    session.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_refresh_token(refresh_token),
            expires_at=now + settings.refresh_token_ttl,
        )
    )
    await session.commit()

    secret = settings.jwt_secret.get_secret_value()
    access_token = create_access_token(user.id, secret, settings.access_token_ttl, now)
    for key, value, path, max_age in (
        (ACCESS_COOKIE, access_token, ACCESS_COOKIE_PATH, settings.access_token_ttl),
        (REFRESH_COOKIE, refresh_token, REFRESH_COOKIE_PATH, settings.refresh_token_ttl),
    ):
        response.set_cookie(
            key,
            value,
            max_age=int(max_age.total_seconds()),
            path=path,
            httponly=True,
            secure=settings.cookie_secure,
            samesite="lax",
        )


def _clear_cookies(response: Response, settings: Settings) -> None:
    for key, path in ((ACCESS_COOKIE, ACCESS_COOKIE_PATH), (REFRESH_COOKIE, REFRESH_COOKIE_PATH)):
        response.delete_cookie(
            key, path=path, httponly=True, secure=settings.cookie_secure, samesite="lax"
        )


@router.post("/auth/signup", status_code=status.HTTP_201_CREATED)
async def signup(
    body: SignupRequest, response: Response, session: SessionDep, settings: SettingsDep
) -> UserOut:
    # Argon2 is deliberately slow; run it off the event loop so other requests keep flowing.
    password_hash = await run_in_threadpool(hash_password, body.password)
    user = User(email=body.email.lower(), name=body.name, password_hash=password_hash)
    session.add(user)
    try:
        await session.flush()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT, "An account with this email already exists."
        ) from None
    await _start_session(session, user, settings, response)
    return UserOut.model_validate(user)


@router.post("/auth/login")
async def login(
    body: LoginRequest, response: Response, session: SessionDep, settings: SettingsDep
) -> UserOut:
    user = await session.scalar(select(User).where(User.email == body.email.lower()))
    stored_hash = user.password_hash if user else None
    if user is None or not await run_in_threadpool(verify_password, body.password, stored_hash):
        # Same message either way, so nobody can probe which emails have accounts.
        raise _unauthorized("Wrong email or password.")
    await _start_session(session, user, settings, response)
    return UserOut.model_validate(user)


@router.post("/auth/refresh")
async def refresh(
    request: Request, response: Response, session: SessionDep, settings: SettingsDep
) -> UserOut:
    """Swaps a refresh token for a new pair. Each refresh token works only once (rotation)."""
    token = request.cookies.get(REFRESH_COOKIE)
    if not token:
        raise _unauthorized("Sign in to continue.")
    stored = await session.scalar(
        select(RefreshToken)
        .where(RefreshToken.token_hash == hash_refresh_token(token))
        .with_for_update()
    )
    if stored is None or stored.expires_at <= datetime.now(UTC):
        raise _unauthorized("Your session has ended. Sign in again.")
    user = await session.get(User, stored.user_id)
    await session.delete(stored)
    if user is None:
        await session.commit()
        raise _unauthorized("Sign in to continue.")
    await _start_session(session, user, settings, response)
    return UserOut.model_validate(user)


@router.post("/auth/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(request: Request, session: SessionDep, settings: SettingsDep) -> Response:
    token = request.cookies.get(REFRESH_COOKIE)
    if token:
        await session.execute(
            delete(RefreshToken).where(RefreshToken.token_hash == hash_refresh_token(token))
        )
        await session.commit()
    response = Response(status_code=status.HTTP_204_NO_CONTENT)
    _clear_cookies(response, settings)
    return response


@router.get("/me")
async def read_me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)


@router.patch("/me")
async def update_me(body: ProfileUpdate, user: CurrentUser, session: SessionDep) -> UserOut:
    if "name" in body.model_fields_set:
        if body.name is None:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Name can't be empty.")
        user.name = body.name
    if "upi_id" in body.model_fields_set:
        user.upi_id = body.upi_id
    await session.commit()
    return UserOut.model_validate(user)
