import { describe, expect, it, vi } from 'vitest'
import { enhanceForOcr, preparePhoto } from './prepareImage'

function pixels(...greys: number[]): Uint8ClampedArray {
  return new Uint8ClampedArray(greys.flatMap((grey) => [grey, grey, grey, 255]))
}

describe('enhanceForOcr', () => {
  it('stretches faded grey print to black text on white paper', () => {
    // Mostly light-grey paper (200) with some mid-grey text (120).
    const image = pixels(...Array<number>(80).fill(200), ...Array<number>(20).fill(120))
    enhanceForOcr(image)

    expect(image[0]).toBe(255)
    expect(image[80 * 4]).toBe(0)
  })

  it('converts colour to greyscale and makes pixels opaque', () => {
    const image = new Uint8ClampedArray([255, 0, 0, 10, 0, 0, 0, 255, 255, 255, 255, 255])
    enhanceForOcr(image)

    const [red, green, blue, alpha] = image
    expect(red).toBe(green)
    expect(green).toBe(blue)
    expect(alpha).toBe(255)
  })
})

describe('preparePhoto', () => {
  it('decodes straight to the target width when the full-size photo cannot be decoded', async () => {
    const bitmap = { width: 1600, height: 3000, close: vi.fn() }
    const decode = vi
      .fn()
      .mockRejectedValueOnce(new DOMException('The source image could not be decoded.'))
      .mockResolvedValueOnce(bitmap)
    vi.stubGlobal('createImageBitmap', decode)
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D)
    const photo = new Blob(['huge photo'], { type: 'image/jpeg' })

    const canvas = await preparePhoto(photo)

    expect(decode).toHaveBeenLastCalledWith(photo, { resizeWidth: 1600, resizeQuality: 'high' })
    expect([canvas.width, canvas.height]).toEqual([1600, 3000])
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
})
