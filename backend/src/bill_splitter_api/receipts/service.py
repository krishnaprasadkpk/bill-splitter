import re
from decimal import ROUND_HALF_UP, Decimal

from .schemas import ExtractedReceipt, LineKind, ReceiptLine, ScannedReceipt

# Anything above ₹10 lakh on a restaurant bill is almost certainly a misread phone number or ID.
MAX_LINE_PAISE = 10_00_000 * 100

# "Round off", "Round-off", "Rounding", "Rounded off".
ROUND_OFF = re.compile(r"\bround", re.IGNORECASE)

DEFAULT_LABELS = {
    LineKind.ITEM: "Item",
    LineKind.TAX: "Tax",
    LineKind.SERVICE_CHARGE: "Service charge",
    LineKind.DISCOUNT: "Discount",
    LineKind.TIP: "Tip",
    LineKind.FEE: "Fee",
}


def to_paise(rupees: float) -> int:
    # Going through str avoids float artefacts such as 8.9 * 100 == 890.0000000000001.
    paise = Decimal(str(rupees)) * 100
    return int(paise.quantize(Decimal(1), rounding=ROUND_HALF_UP))


def to_scanned_receipt(extracted: ExtractedReceipt) -> ScannedReceipt:
    """Converts the model's rupee amounts to paise and drops lines that cannot be right."""
    lines: list[ReceiptLine] = []
    for line in extracted.lines:
        amount = to_paise(line.amount)
        if amount == 0 or abs(amount) > MAX_LINE_PAISE:
            continue
        # A negative line (e.g. "Round off -0.20") reduces the bill, so it is a discount.
        kind = LineKind.DISCOUNT if amount < 0 else line.kind
        label = " ".join(line.label.split()) or DEFAULT_LABELS[kind]
        lines.append(ReceiptLine(kind=kind, label=label, amount=abs(amount)))

    total = to_paise(extracted.total) if extracted.total is not None else None
    if total is not None and not 0 < total <= MAX_LINE_PAISE:
        total = None
    if total is not None:
        lines = _fix_round_off_direction(lines, total)
    return ScannedReceipt(lines=lines, total=total)


def _signed(line: ReceiptLine) -> int:
    return -line.amount if line.kind == LineKind.DISCOUNT else line.amount


def _fix_round_off_direction(lines: list[ReceiptLine], total: int) -> list[ReceiptLine]:
    """Sets each round-off line to add or subtract, whichever makes the lines match the total.

    Bills often print the round-off without a sign, so the arithmetic is more reliable than the
    model's guess. Lines are left alone if neither direction matches (e.g. a misread amount).
    """
    round_offs = [index for index, line in enumerate(lines) if ROUND_OFF.search(line.label)]
    if len(round_offs) != 1:
        return lines
    index = round_offs[0]
    round_off = lines[index]
    others = sum(_signed(line) for position, line in enumerate(lines) if position != index)

    difference = total - others
    if abs(difference) != round_off.amount:
        return lines
    kind = LineKind.FEE if difference > 0 else LineKind.DISCOUNT
    return [*lines[:index], round_off.model_copy(update={"kind": kind}), *lines[index + 1 :]]
