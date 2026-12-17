from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from bill_splitter_api.accounts.router import ACCESS_COOKIE, REFRESH_COOKIE
from bill_splitter_api.accounts.security import create_access_token
from bill_splitter_api.config import get_settings
from bill_splitter_api.main import app

pytestmark = pytest.mark.usefixtures("database")

KRISH = {"name": "Krish", "email": "Krish@Example.com", "password": "correct horse"}


@pytest.fixture
def client() -> Iterator[TestClient]:
    with TestClient(app) as test_client:
        yield test_client


def signup(client: TestClient, **overrides: Any) -> Any:
    return client.post("/api/auth/signup", json={**KRISH, **overrides})


def test_signup_signs_the_user_in(client: TestClient) -> None:
    response = signup(client)

    assert response.status_code == 201
    user = response.json()
    assert user["email"] == "krish@example.com"
    assert user["upi_id"] is None
    assert client.get("/api/me").json() == user


def test_signup_rejects_a_taken_email_in_any_case(client: TestClient) -> None:
    signup(client)

    response = signup(client, email="KRISH@example.com")

    assert response.status_code == 409


def test_signup_rejects_short_passwords(client: TestClient) -> None:
    assert signup(client, password="short").status_code == 422


def test_login_with_the_right_password(client: TestClient) -> None:
    signup(client)
    client.cookies.clear()

    response = client.post(
        "/api/auth/login", json={"email": "krish@example.com", "password": "correct horse"}
    )

    assert response.status_code == 200
    assert client.get("/api/me").json()["name"] == "Krish"


@pytest.mark.parametrize(
    ("email", "password"),
    [("krish@example.com", "wrong password"), ("nobody@example.com", "correct horse")],
)
def test_login_gives_one_error_for_wrong_email_or_password(
    client: TestClient, email: str, password: str
) -> None:
    signup(client)
    client.cookies.clear()

    response = client.post("/api/auth/login", json={"email": email, "password": password})

    assert response.status_code == 401
    assert response.json() == {"detail": "Wrong email or password."}


def test_me_needs_a_valid_access_token(client: TestClient) -> None:
    signup(client)
    user_id = UUID(client.get("/api/me").json()["id"])
    now = datetime.now(UTC)
    ttl = timedelta(minutes=15)
    secret = get_settings().jwt_secret.get_secret_value()
    expired = create_access_token(user_id, secret, ttl, now - timedelta(hours=1))
    forged = create_access_token(user_id, secret + "-but-different", ttl, now)

    for token in (None, expired, forged):
        client.cookies.clear()
        if token:
            client.cookies.set(ACCESS_COOKIE, token, path="/api")
        assert client.get("/api/me").status_code == 401


def test_refresh_rotates_the_refresh_token(client: TestClient) -> None:
    signup(client)
    first_refresh = client.cookies.get(REFRESH_COOKIE)

    assert client.post("/api/auth/refresh").status_code == 200
    assert client.cookies.get(REFRESH_COOKIE) != first_refresh

    client.cookies.clear()
    client.cookies.set(REFRESH_COOKIE, first_refresh or "", path="/api/auth")
    assert client.post("/api/auth/refresh").status_code == 401


def test_logout_ends_the_session(client: TestClient) -> None:
    signup(client)
    refresh_token = client.cookies.get(REFRESH_COOKIE)

    assert client.post("/api/auth/logout").status_code == 204
    assert client.get("/api/me").status_code == 401

    client.cookies.set(REFRESH_COOKIE, refresh_token or "", path="/api/auth")
    assert client.post("/api/auth/refresh").status_code == 401


def test_update_profile(client: TestClient) -> None:
    signup(client)

    updated = client.patch("/api/me", json={"name": " Krishna ", "upi_id": " Krish.K@OkAxis "})
    assert updated.status_code == 200
    assert updated.json()["name"] == "Krishna"
    assert updated.json()["upi_id"] == "krish.k@okaxis"

    cleared = client.patch("/api/me", json={"upi_id": None})
    assert cleared.json()["upi_id"] is None
    assert cleared.json()["name"] == "Krishna"


@pytest.mark.parametrize("change", [{"upi_id": "not-a-upi-id"}, {"name": None}, {"name": "  "}])
def test_update_profile_rejects_bad_values(client: TestClient, change: dict[str, Any]) -> None:
    signup(client)

    assert client.patch("/api/me", json=change).status_code == 422
