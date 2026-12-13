import { describe, expect, it } from 'vitest'
import { enhanceForOcr } from './prepareImage'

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
