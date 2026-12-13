import { afterEach, describe, expect, it, vi } from 'vitest'
import { NotABillError, scanWithAi } from './scanWithAi'

function respondWith(status: number, body: unknown) {
  const fetchMock = vi.fn(() => Promise.resolve(Response.json(body, { status })))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const signal = new AbortController().signal

describe('scanWithAi', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('uploads the photo and returns the lines in paise', async () => {
    const fetchMock = respondWith(200, {
      lines: [{ kind: 'tax', label: 'CGST 2.5%', amount: 890 }],
      total: 37400,
    })

    const receipt = await scanWithAi(new Blob(['jpeg']), signal)

    expect(receipt).toEqual({
      lines: [{ kind: 'tax', label: 'CGST 2.5%', amount: 890 }],
      total: 37400,
    })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/receipts/scan',
      expect.objectContaining({ method: 'POST', signal }),
    )
  })

  it('tells a non-bill photo apart from other failures', async () => {
    respondWith(422, { detail: 'This photo does not look like a bill.' })
    await expect(scanWithAi(new Blob(), signal)).rejects.toBeInstanceOf(NotABillError)

    respondWith(502, { detail: 'Could not read the bill right now.' })
    await expect(scanWithAi(new Blob(), signal)).rejects.not.toBeInstanceOf(NotABillError)
  })

  it('rejects a response that does not match the expected shape', async () => {
    respondWith(200, { lines: [{ kind: 'dessert', label: 'Cake', amount: 100 }], total: null })

    await expect(scanWithAi(new Blob(), signal)).rejects.toThrow('Unexpected scan line')
  })
})
