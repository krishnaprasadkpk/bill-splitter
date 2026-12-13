import { useState } from 'react'
import ReactCrop, { type PercentCrop } from 'react-image-crop'
import 'react-image-crop/dist/ReactCrop.css'
import { Button } from '@/shared/ui/Button'
import { Hint } from '@/shared/ui/Hint'
import type { CropArea } from './prepareImage'
import styles from './ReceiptCrop.module.css'

const INITIAL_CROP: PercentCrop = { unit: '%', x: 10, y: 10, width: 80, height: 80 }

interface ReceiptCropProps {
  imageUrl: string
  onConfirm: (area: CropArea) => void
  onCancel: () => void
}

/** Lets the user frame just the bill so OCR ignores the table, hands, and background. */
export function ReceiptCrop({ imageUrl, onConfirm, onCancel }: ReceiptCropProps) {
  const [crop, setCrop] = useState<PercentCrop>(INITIAL_CROP)

  return (
    <section className={styles.crop} aria-labelledby="receipt-crop-title">
      <h3 id="receipt-crop-title">Frame the bill</h3>
      <Hint>
        Drag the corners so the box covers only the bill, from the first item to the total.
      </Hint>
      <ReactCrop
        crop={crop}
        keepSelection
        ruleOfThirds
        onChange={(_, percentCrop) => {
          setCrop(percentCrop)
        }}
      >
        <img className={styles.photo} src={imageUrl} alt="The bill photo to crop" />
      </ReactCrop>
      <div className={styles.actions}>
        <Button
          onClick={() => {
            onConfirm({
              x: crop.x / 100,
              y: crop.y / 100,
              width: crop.width / 100,
              height: crop.height / 100,
            })
          }}
        >
          Read this area
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </section>
  )
}
