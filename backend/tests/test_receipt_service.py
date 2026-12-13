from bill_splitter_api.receipts.schemas import ExtractedLine, ExtractedReceipt, LineKind
from bill_splitter_api.receipts.service import to_paise, to_scanned_receipt


def receipt(*lines: ExtractedLine, total: float | None = None) -> ExtractedReceipt:
    return ExtractedReceipt(is_receipt=True, lines=list(lines), total=total)


def test_converts_rupees_to_paise_without_float_errors() -> None:
    assert to_paise(8.9) == 890
    assert to_paise(0.29) == 29
    assert to_paise(1.005) == 101
    assert to_paise(-0.2) == -20


def test_turns_negative_lines_into_discounts() -> None:
    result = to_scanned_receipt(
        receipt(ExtractedLine(kind=LineKind.FEE, label="Round off", amount=-0.2))
    )

    assert [line.model_dump() for line in result.lines] == [
        {"kind": LineKind.DISCOUNT, "label": "Round off", "amount": 20}
    ]


def test_drops_zero_and_implausible_amounts() -> None:
    result = to_scanned_receipt(
        receipt(
            ExtractedLine(kind=LineKind.ITEM, label="Water", amount=0),
            ExtractedLine(kind=LineKind.ITEM, label="Phone", amount=9449519449),
            ExtractedLine(kind=LineKind.ITEM, label="Tea", amount=20),
            total=9449519449,
        )
    )

    assert [line.label for line in result.lines] == ["Tea"]
    assert result.total is None


def test_tidies_labels_and_fills_blank_ones() -> None:
    result = to_scanned_receipt(
        receipt(
            ExtractedLine(kind=LineKind.ITEM, label="  Masala   Dosa ", amount=90),
            ExtractedLine(kind=LineKind.SERVICE_CHARGE, label=" ", amount=10),
        )
    )

    assert [line.label for line in result.lines] == ["Masala Dosa", "Service charge"]


def bill_with_round_off(kind: LineKind, round_off: float, total: float) -> ExtractedReceipt:
    return receipt(
        ExtractedLine(kind=LineKind.ITEM, label="Appam + Egg", amount=178),
        ExtractedLine(kind=LineKind.ITEM, label="Porotta + Veg", amount=178),
        ExtractedLine(kind=LineKind.TAX, label="SGST 2.5%", amount=8.9),
        ExtractedLine(kind=LineKind.TAX, label="CGST 2.5%", amount=8.9),
        ExtractedLine(kind=kind, label="Round off", amount=round_off),
        total=total,
    )


def test_adds_a_round_off_that_raises_the_bill_to_the_total() -> None:
    result = to_scanned_receipt(bill_with_round_off(LineKind.DISCOUNT, 0.2, 374))

    assert result.lines[-1].kind == LineKind.FEE


def test_subtracts_a_round_off_that_lowers_the_bill_to_the_total() -> None:
    result = to_scanned_receipt(bill_with_round_off(LineKind.FEE, 0.8, 373))

    assert result.lines[-1].kind == LineKind.DISCOUNT


def bill_without_round_off(total: float) -> ExtractedReceipt:
    return receipt(
        ExtractedLine(kind=LineKind.ITEM, label="Veg Meals", amount=158),
        ExtractedLine(kind=LineKind.ITEM, label="Chocolate", amount=68),
        ExtractedLine(kind=LineKind.TAX, label="GST @ 5.00%", amount=11.3),
        total=total,
    )


def test_adds_a_missing_round_off_that_lowers_the_bill() -> None:
    result = to_scanned_receipt(bill_without_round_off(237))

    assert result.lines[-1].model_dump() == {
        "kind": LineKind.DISCOUNT,
        "label": "Round off",
        "amount": 30,
    }


def test_adds_a_missing_round_off_that_raises_the_bill() -> None:
    result = to_scanned_receipt(bill_without_round_off(238))

    assert result.lines[-1].model_dump() == {
        "kind": LineKind.FEE,
        "label": "Round off",
        "amount": 70,
    }


def test_does_not_invent_a_round_off_for_larger_gaps_or_non_rupee_totals() -> None:
    assert len(to_scanned_receipt(bill_without_round_off(240)).lines) == 3
    assert len(to_scanned_receipt(bill_without_round_off(237.5)).lines) == 3


def test_keeps_the_round_off_as_read_when_neither_direction_matches() -> None:
    result = to_scanned_receipt(bill_with_round_off(LineKind.FEE, 0.2, 380))

    assert result.lines[-1].kind == LineKind.FEE
