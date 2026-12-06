import { useEffect, useId, useRef, useState } from "react"
import { useIssuePhotoUrl } from "../../hooks/useIssuePhotoUrl"
import { Button } from "../ui/Button"
import Icon from "../ui/Icon"
import styles from "./ReportPhoto.module.css"

type ReportPhotoProps = {
  issueId: number
  /** The report's title, used to name the popup */
  title: string
}

// A "View photo" link. Clicking it opens the report's photo in a popup.
// The photo is only downloaded when the popup opens, so lists with many photos stay light.
export default function ReportPhoto({ issueId, title }: ReportPhotoProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button type="button" className={styles.link} onClick={() => setOpen(true)} aria-haspopup="dialog">
        <Icon name="eye" size={16} />
        View photo
        <span className="visually-hidden"> for {title}</span>
      </button>
      {open && <PhotoDialog issueId={issueId} title={title} onClose={() => setOpen(false)} />}
    </>
  )
}

type PhotoDialogProps = ReportPhotoProps & {
  onClose: () => void
}

// A modal <dialog>: the page behind it cannot be used, Escape closes it, and focus returns to the link afterwards.
function PhotoDialog({ issueId, title, onClose }: PhotoDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const headingId = useId()
  const { url, loading, failed } = useIssuePhotoUrl(issueId)
  const [cannotDraw, setCannotDraw] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={headingId}
      onClose={onClose}
      // Browsers close a modal dialog on Escape themselves. Doing it here as well keeps it working everywhere.
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault()
          event.currentTarget.close()
        }
      }}
      // The inner box fills the dialog, so a click that lands on the dialog itself is a click on the dark backdrop
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
    >
      <div className={styles.content}>
        <div className={styles.header}>
          <h2 id={headingId} className={styles.heading}>
            Photo for “{title}”
          </h2>
          <Button variant="secondary" size="sm" onClick={() => dialogRef.current?.close()}>
            Close
          </Button>
        </div>

        {loading && (
          <p className="text-muted" role="status">
            Loading photo…
          </p>
        )}
        {(failed || cannotDraw) && <p role="alert">The photo could not be loaded. Close this and try again.</p>}
        {url && !cannotDraw && (
          <img
            className={styles.image}
            src={url}
            alt={`Photo attached to “${title}”`}
            onError={() => setCannotDraw(true)}
          />
        )}
      </div>
    </dialog>
  )
}
