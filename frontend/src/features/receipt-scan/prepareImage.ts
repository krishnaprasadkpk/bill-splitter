// Tesseract reads best when text is roughly 20–40px tall; a receipt ~1600px wide gets there.
// It also keeps uploads to the AI reader small without losing detail.
const TARGET_WIDTH = 1600
const MAX_UPSCALE = 3

/** Draws the whole photo onto a canvas, upright and resized to a width that reads well. */
export async function preparePhoto(photo: Blob): Promise<HTMLCanvasElement> {
  // createImageBitmap applies the photo's EXIF rotation, so phone photos are upright.
  // Phones can run out of memory decoding a 50+ megapixel photo at full size; decoding it
  // straight to the target width needs a fraction of that.
  const bitmap = await createImageBitmap(photo).catch(() =>
    createImageBitmap(photo, { resizeWidth: TARGET_WIDTH, resizeQuality: 'high' }),
  )
  const scale = Math.min(MAX_UPSCALE, TARGET_WIDTH / bitmap.width)

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Canvas is not supported in this browser')

  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas
}

export function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Could not encode the photo'))
      },
      'image/jpeg',
      0.9,
    )
  })
}

/** Boosts contrast in place so the offline reader sees dark text on a white background. */
export function enhanceCanvasForOcr(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Canvas is not supported in this browser')
  const image = context.getImageData(0, 0, canvas.width, canvas.height)
  enhanceForOcr(image.data)
  context.putImageData(image, 0, 0)
  return canvas
}

/**
 * Converts RGBA pixels to greyscale in place and stretches contrast so the darkest 2% become
 * black and the brightest 2% white. This evens out dim photos and grey thermal-paper print.
 */
export function enhanceForOcr(pixels: Uint8ClampedArray): void {
  const pixelCount = pixels.length / 4
  const luminance = new Uint8Array(pixelCount)
  const histogram = new Uint32Array(256)

  for (let index = 0; index < pixelCount; index++) {
    const offset = index * 4
    const value = Math.round(
      0.299 * (pixels[offset] ?? 0) +
        0.587 * (pixels[offset + 1] ?? 0) +
        0.114 * (pixels[offset + 2] ?? 0),
    )
    luminance[index] = value
    histogram[value] = (histogram[value] ?? 0) + 1
  }

  const low = percentile(histogram, pixelCount, 0.02)
  const high = percentile(histogram, pixelCount, 0.98)
  const range = Math.max(1, high - low)

  for (let index = 0; index < pixelCount; index++) {
    const offset = index * 4
    const stretched = (((luminance[index] ?? 0) - low) * 255) / range
    pixels[offset] = stretched
    pixels[offset + 1] = stretched
    pixels[offset + 2] = stretched
    pixels[offset + 3] = 255
  }
}

function percentile(histogram: Uint32Array, total: number, fraction: number): number {
  const target = total * fraction
  let seen = 0
  for (let value = 0; value < histogram.length; value++) {
    seen += histogram[value] ?? 0
    if (seen > target) return value
  }
  return histogram.length - 1
}
