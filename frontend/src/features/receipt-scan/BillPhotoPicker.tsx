import { Camera, ImageIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { useMediaQuery } from '@/shared/lib/useMediaQuery'
import { Button, type ButtonVariant } from '@/shared/ui/Button'
import styles from './BillPhotoPicker.module.css'

/** Phones and tablets. Desktop browsers ignore `capture`, so they go straight to the file picker. */
const TOUCH_QUERY = '(pointer: coarse)'

interface BillPhotoPickerProps {
  variant: ButtonVariant
  children: ReactNode
  onPhoto: (photo: File) => void
}

/**
 * A button that gets a bill photo. On phones it asks every time whether to take a photo or pick
 * one from the gallery, because Android's own picker often has no camera option.
 */
export function BillPhotoPicker({ variant, children, onPhoto }: BillPhotoPickerProps) {
  const isTouch = useMediaQuery(TOUCH_QUERY)
  const [choosing, setChoosing] = useState(false)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const galleryInputRef = useRef<HTMLInputElement>(null)

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Reset so choosing the same photo again still triggers a scan.
    event.target.value = ''
    if (file) onPhoto(file)
  }

  function open(input: HTMLInputElement | null) {
    setChoosing(false)
    input?.click()
  }

  return (
    <>
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        aria-label="Bill photo from camera"
        hidden
        onChange={handleChange}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        aria-label="Bill photo"
        hidden
        onChange={handleChange}
      />
      <Button
        variant={variant}
        onClick={() => {
          if (isTouch) setChoosing(true)
          else open(galleryInputRef.current)
        }}
      >
        {children}
      </Button>
      {choosing && (
        <PhotoSourceSheet
          onCamera={() => {
            open(cameraInputRef.current)
          }}
          onGallery={() => {
            open(galleryInputRef.current)
          }}
          onClose={() => {
            setChoosing(false)
          }}
        />
      )}
    </>
  )
}

function PhotoSourceSheet({
  onCamera,
  onGallery,
  onClose,
}: {
  onCamera: () => void
  onGallery: () => void
  onClose: () => void
}) {
  const firstOptionRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    firstOptionRef.current?.focus()
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [onClose])

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="photo-source-title"
        className={styles.sheet}
        onClick={(event) => {
          event.stopPropagation()
        }}
      >
        <h2 id="photo-source-title" className={styles.title}>
          Add bill photo
        </h2>
        <button ref={firstOptionRef} type="button" className={styles.option} onClick={onCamera}>
          <Camera aria-hidden="true" size={22} />
          Take photo
        </button>
        <button type="button" className={styles.option} onClick={onGallery}>
          <ImageIcon aria-hidden="true" size={22} />
          Choose from gallery
        </button>
        <Button variant="text" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </div>
  )
}
