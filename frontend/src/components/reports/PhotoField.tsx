import { useId, useRef, type ChangeEvent } from "react"
import { PHOTO_ACCEPT } from "../../utils/photo"
import { Button } from "../ui/Button"
import styles from "./PhotoField.module.css"

type PhotoFieldProps = {
  /** The photo the person will get when they save (their new choice, or the one already on the report) */
  previewUrl: string | null
  /** True while the report's current photo is still downloading */
  loading: boolean
  error: string | null
  onChoose: (file: File) => void
  onRemove: () => void
  disabled: boolean
}

// Optional photo for a report: pick an image, see it, replace it or remove it.
export default function PhotoField({ previewUrl, loading, error, onChoose, onRemove, disabled }: PhotoFieldProps) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Clear the input so choosing the same file again still fires a change
    event.target.value = ""
    if (file) onChoose(file)
  }

  return (
    <div className={styles.field} role="group" aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint`}>
      <p id={`${id}-label`} className={styles.label}>
        Photo <span className={styles.optional}>(optional)</span>
      </p>
      <p id={`${id}-hint`} className={styles.hint}>
        A JPEG, PNG, or WebP image up to 2 MB. Your photo helps staff see the problem.
      </p>

      {previewUrl && <img className={styles.preview} src={previewUrl} alt="Photo for this report" />}
      {!previewUrl && loading && (
        <p className="text-muted" role="status">
          Loading the current photo…
        </p>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <div className={styles.actions}>
        <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()} disabled={disabled}>
          {previewUrl ? "Replace photo" : "Add a photo"}
        </Button>
        {previewUrl && (
          <Button variant="ghost" size="sm" onClick={onRemove} disabled={disabled}>
            Remove photo
          </Button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={PHOTO_ACCEPT}
        className={styles.fileInput}
        tabIndex={-1}
        aria-hidden="true"
        onChange={handleChange}
        disabled={disabled}
      />
    </div>
  )
}
