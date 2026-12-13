from collections.abc import Iterator
from typing import Any

import pytest
from fastapi.testclient import TestClient

from bill_splitter_api.config import Settings, get_settings
from bill_splitter_api.main import app
from bill_splitter_api.receipts.extractor import ExtractionError
from bill_splitter_api.receipts.router import get_extractor
from bill_splitter_api.receipts.schemas import ExtractedLine, ExtractedReceipt, LineKind


class FakeExtractor:
    def __init__(self, result: ExtractedReceipt | Exception) -> None:
        self.result = result
        self.calls: list[tuple[bytes, str]] = []

    async def extract(self, image: bytes, mime_type: str) -> ExtractedReceipt:
        self.calls.append((image, mime_type))
        if isinstance(self.result, Exception):
            raise self.result
        return self.result


BILL = ExtractedReceipt(
    is_receipt=True,
    lines=[
        ExtractedLine(kind=LineKind.ITEM, label="Appam + Egg", amount=180),
        ExtractedLine(kind=LineKind.ITEM, label="Porotta + Veg", amount=176),
        ExtractedLine(kind=LineKind.TAX, label="SGST 2.5%", amount=8.9),
        ExtractedLine(kind=LineKind.TAX, label="CGST 2.5%", amount=8.9),
        ExtractedLine(kind=LineKind.FEE, label="Round off", amount=0.2),
    ],
    total=374,
)


@pytest.fixture
def client() -> Iterator[TestClient]:
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def use_extractor(result: ExtractedReceipt | Exception) -> FakeExtractor:
    extractor = FakeExtractor(result)
    app.dependency_overrides[get_extractor] = lambda: extractor
    return extractor


def scan(
    client: TestClient, content_type: str = "image/jpeg", data: bytes = b"jpeg"
) -> dict[str, Any]:
    response = client.post("/api/receipts/scan", files={"photo": ("bill.jpg", data, content_type)})
    return {"status": response.status_code, "body": response.json()}


def test_returns_lines_in_paise(client: TestClient) -> None:
    extractor = use_extractor(BILL)

    result = scan(client, data=b"jpeg-bytes")

    assert result["status"] == 200
    assert result["body"] == {
        "lines": [
            {"kind": "item", "label": "Appam + Egg", "amount": 18000},
            {"kind": "item", "label": "Porotta + Veg", "amount": 17600},
            {"kind": "tax", "label": "SGST 2.5%", "amount": 890},
            {"kind": "tax", "label": "CGST 2.5%", "amount": 890},
            {"kind": "fee", "label": "Round off", "amount": 20},
        ],
        "total": 37400,
    }
    assert extractor.calls == [(b"jpeg-bytes", "image/jpeg")]


def test_rejects_files_that_are_not_photos(client: TestClient) -> None:
    extractor = use_extractor(BILL)

    result = scan(client, content_type="application/pdf")

    assert result["status"] == 415
    assert extractor.calls == []


def test_rejects_photos_over_the_size_limit(client: TestClient) -> None:
    use_extractor(BILL)
    app.dependency_overrides[get_settings] = lambda: Settings(max_upload_bytes=4)

    assert scan(client, data=b"12345")["status"] == 413


def test_reports_a_photo_that_is_not_a_bill(client: TestClient) -> None:
    use_extractor(ExtractedReceipt(is_receipt=False, lines=[], total=None))

    result = scan(client)

    assert result == {"status": 422, "body": {"detail": "This photo does not look like a bill."}}


def test_hides_ai_failures_behind_a_friendly_error(client: TestClient) -> None:
    use_extractor(ExtractionError("quota exceeded for key abc"))

    result = scan(client)

    assert result == {
        "status": 502,
        "body": {"detail": "Could not read the bill right now. Try again."},
    }


def test_is_unavailable_without_an_api_key(client: TestClient) -> None:
    app.dependency_overrides[get_settings] = lambda: Settings(gemini_api_key=None)

    assert scan(client)["status"] == 503
