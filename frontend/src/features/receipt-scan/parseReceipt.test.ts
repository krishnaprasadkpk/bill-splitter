import { describe, expect, it } from 'vitest'
import { parseReceipt } from './parseReceipt'

const TYPICAL_RECEIPT = `
SPICE GARDEN RESTAURANT
GSTIN: 29ABCDE1234F1Z5
Bill No: 1042   Table: 7
Date: 03/12/2026  21:40
Item            Qty  Rate   Amount
1 Paneer Tikka   2  250.00  500.00
2 Butter Naan    4   40.00  160.00
3 Dal Makhani    1  300.00  300.00
Sub Total                   960.00
CGST @2.5%                   24.00
SGST @2.5%                   24.00
Service Charge 5%            48.00
Discount                    -50.00
Grand Total               1,006.00
Paid by UPI               1,006.00
Thank you! Visit again
`

describe('parseReceipt', () => {
  it('reads items, taxes, charges, discounts, and the total from a typical bill', () => {
    expect(parseReceipt(TYPICAL_RECEIPT)).toEqual({
      lines: [
        { kind: 'item', label: 'Paneer Tikka', amount: 50000 },
        { kind: 'item', label: 'Butter Naan', amount: 16000 },
        { kind: 'item', label: 'Dal Makhani', amount: 30000 },
        { kind: 'tax', label: 'CGST @2.5%', amount: 2400 },
        { kind: 'tax', label: 'SGST @2.5%', amount: 2400 },
        { kind: 'service-charge', label: 'Service Charge 5%', amount: 4800 },
        { kind: 'discount', label: 'Discount', amount: 5000 },
      ],
      total: 100600,
    })
  })

  it.each([
    ['Masala Dosa Rs. 120', 12000],
    ['Masala Dosa ₹120.5', 12050],
    ['Masala Dosa 120,50', 12050],
    ['Masala Dosa 1,20,000.00', 12000000],
  ])('reads the amount in %j', (line, amount) => {
    expect(parseReceipt(line).lines).toEqual([{ kind: 'item', label: 'Masala Dosa', amount }])
  })

  it('keeps numbers that are part of an item name', () => {
    expect(parseReceipt('Coke 300ml x 2 120.00').lines).toEqual([
      { kind: 'item', label: 'Coke 300ml', amount: 12000 },
    ])
  })

  it('treats a negative round-off as a discount and a positive one as a fee', () => {
    expect(parseReceipt('Round Off -0.40\nRound off 0.60').lines).toEqual([
      { kind: 'discount', label: 'Round Off', amount: 40 },
      { kind: 'fee', label: 'Round off', amount: 60 },
    ])
  })

  it('classifies tips and delivery fees', () => {
    expect(
      parseReceipt('Tip 100\nPacking Charges 30\nDelivery fee 40').lines.map((l) => l.kind),
    ).toEqual(['tip', 'fee', 'fee'])
  })

  it('ignores headers, phone numbers, zero amounts, and lines without prices', () => {
    const text = 'Ph: 9876543210\n9876543210\nTotal Qty 7\nWater Bottle 0.00\nKOT 15\nNo price here'
    expect(parseReceipt(text)).toEqual({ lines: [], total: null })
  })

  it('uses the last total when a bill prints several', () => {
    expect(parseReceipt('Total 960.00\nNet Amount 1,006.00').total).toBe(100600)
  })

  // Based on a real restaurant bill photo.
  it('reads "/-" totals and skips the item count', () => {
    const text = `APPAM + EGG 1 178 178.00
PorOTTA + VEG. 1 178 178.00
Tot Item : 2
SGST 2.5% : 8.90
CGST 2.5% : 8.90
Round off 0.20
BILL AMOUNT 374.00/-`
    expect(parseReceipt(text)).toEqual({
      lines: [
        { kind: 'item', label: 'APPAM + EGG', amount: 17800 },
        { kind: 'item', label: 'PorOTTA + VEG', amount: 17800 },
        { kind: 'tax', label: 'SGST 2.5%', amount: 890 },
        { kind: 'tax', label: 'CGST 2.5%', amount: 890 },
        { kind: 'fee', label: 'Round off', amount: 20 },
      ],
      total: 37400,
    })
  })
})
