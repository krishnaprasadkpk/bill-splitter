from collections.abc import Iterator
from typing import Any

import pytest
from fastapi.testclient import TestClient

from bill_splitter_api.main import app

pytestmark = pytest.mark.usefixtures("database")

BILL = {"title": "Dinner", "friends": [{"id": "k", "name": "Krish"}], "mode": "equal"}


@pytest.fixture
def client() -> Iterator[TestClient]:
    with TestClient(app) as test_client:
        yield test_client


def sign_up(client: TestClient, email: str = "krish@example.com") -> None:
    response = client.post(
        "/api/auth/signup", json={"name": "Krish", "email": email, "password": "correct horse"}
    )
    assert response.status_code == 201


def ids(response: Any) -> list[str]:
    return [split["id"] for split in response.json()]


def test_splits_need_an_account(client: TestClient) -> None:
    assert client.get("/api/splits").status_code == 401
    assert client.put("/api/splits/a1", json={"bill": BILL}).status_code == 401


def test_saved_splits_are_listed_newest_change_first(client: TestClient) -> None:
    sign_up(client)
    client.put("/api/splits/a1", json={"bill": BILL})
    client.put("/api/splits/b2", json={"bill": BILL})

    saved = client.put("/api/splits/a1", json={"bill": {**BILL, "title": "Lunch"}})

    assert saved.status_code == 200
    listed = client.get("/api/splits")
    assert ids(listed) == ["a1", "b2"]
    assert listed.json()[0]["bill"]["title"] == "Lunch"


def test_delete_removes_a_split_and_is_safe_to_repeat(client: TestClient) -> None:
    sign_up(client)
    client.put("/api/splits/a1", json={"bill": BILL})

    assert client.delete("/api/splits/a1").status_code == 204
    assert client.delete("/api/splits/a1").status_code == 204
    assert client.get("/api/splits").json() == []


def test_users_only_see_and_change_their_own_splits(client: TestClient) -> None:
    sign_up(client, "krish@example.com")
    client.put("/api/splits/a1", json={"bill": BILL})
    client.post("/api/auth/logout")

    sign_up(client, "asha@example.com")
    client.put("/api/splits/a1", json={"bill": {**BILL, "title": "Asha's"}})
    client.delete("/api/splits/a1")
    assert client.get("/api/splits").json() == []

    client.post("/api/auth/logout")
    client.post("/api/auth/login", json={"email": "krish@example.com", "password": "correct horse"})
    assert client.get("/api/splits").json()[0]["bill"]["title"] == "Dinner"


@pytest.mark.parametrize(
    ("split_id", "body"),
    [
        ("bad id!", {"bill": BILL}),
        ("a" * 65, {"bill": BILL}),
        ("a1", {"bill": ["not", "an", "object"]}),
        ("a1", {"bill": {"notes": "x" * 70_000}}),
    ],
)
def test_rejects_bad_ids_and_bills(client: TestClient, split_id: str, body: Any) -> None:
    sign_up(client)

    assert client.put(f"/api/splits/{split_id}", json=body).status_code == 422
