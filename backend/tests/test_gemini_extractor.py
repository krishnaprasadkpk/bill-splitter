import asyncio
from types import SimpleNamespace
from typing import Any, cast

import pytest
from google import genai
from google.genai import errors

from bill_splitter_api.receipts.extractor import ExtractionError, GeminiReceiptExtractor
from bill_splitter_api.receipts.schemas import ExtractedReceipt

RECEIPT = ExtractedReceipt(is_receipt=True, lines=[], total=100)


def api_error(code: int) -> errors.APIError:
    error_type = errors.ServerError if code >= 500 else errors.ClientError
    return error_type(code, {"error": {"code": code, "message": "nope", "status": "X"}})


STALL = Exception("never answers")


class FakeModels:
    def __init__(self, results: dict[str, ExtractedReceipt | Exception]) -> None:
        self.results = results
        self.calls: list[str] = []

    async def generate_content(self, *, model: str, **_: Any) -> Any:
        self.calls.append(model)
        result = self.results[model]
        if result is STALL:
            await asyncio.sleep(60)
        if isinstance(result, Exception):
            raise result
        return SimpleNamespace(parsed=result, text=None)


def make_extractor(
    results: dict[str, ExtractedReceipt | Exception],
) -> tuple[GeminiReceiptExtractor, FakeModels]:
    models = FakeModels(results)
    client = cast(genai.Client, SimpleNamespace(aio=SimpleNamespace(models=models)))
    return GeminiReceiptExtractor(client, list(results), timeout_seconds=0.05), models


def extract(extractor: GeminiReceiptExtractor) -> ExtractedReceipt:
    return asyncio.run(extractor.extract(b"img", "image/jpeg"))


def test_uses_the_main_model_when_it_works() -> None:
    extractor, models = make_extractor({"main": RECEIPT, "backup": RECEIPT})

    assert extract(extractor) == RECEIPT
    assert models.calls == ["main"]


@pytest.mark.parametrize("code", [429, 500, 503, 504])
def test_falls_back_when_the_main_model_is_busy(code: int) -> None:
    extractor, models = make_extractor({"main": api_error(code), "backup": RECEIPT})

    assert extract(extractor) == RECEIPT
    assert models.calls == ["main", "backup"]


def test_falls_back_when_the_main_model_stalls() -> None:
    extractor, models = make_extractor({"main": STALL, "backup": RECEIPT})

    assert extract(extractor) == RECEIPT
    assert models.calls == ["main", "backup"]


def test_fails_when_the_last_model_stalls() -> None:
    extractor, models = make_extractor({"main": api_error(503), "backup": STALL})

    with pytest.raises(ExtractionError):
        extract(extractor)
    assert models.calls == ["main", "backup"]


def test_does_not_fall_back_on_a_bad_request() -> None:
    extractor, models = make_extractor({"main": api_error(400), "backup": RECEIPT})

    with pytest.raises(ExtractionError):
        extract(extractor)
    assert models.calls == ["main"]


def test_fails_when_every_model_is_busy() -> None:
    extractor, models = make_extractor({"main": api_error(503), "backup": api_error(503)})

    with pytest.raises(ExtractionError, match="503"):
        extract(extractor)
    assert models.calls == ["main", "backup"]
