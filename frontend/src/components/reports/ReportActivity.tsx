import { useEffect, useId, useState, type FormEvent } from "react"
import { addStaffComment, getIssueActivity } from "../../api/issues"
import type { IssueActivityResponse, StaffComment } from "../../types/models"
import { formatDate } from "../../utils/format"
import { focusFirstInvalidField } from "../../utils/focus"
import { getStatusMeta } from "../../utils/status"
import Alert from "../ui/Alert"
import Badge from "../ui/Badge"
import { Button } from "../ui/Button"
import Card from "../ui/Card"
import { FormField, Textarea } from "../ui/FormField"
import styles from "./ReportActivity.module.css"

// Same limit as the backend (validateComment)
const COMMENT_MAX = 500

type ReportActivityProps = {
  issueId: number
  /** Staff see the form for adding a note. Everyone else sees the notes and history. */
  isStaff: boolean
}

// Status history and staff notes for one report. Anyone who can see the report can read this.
export default function ReportActivity({ issueId, isStaff }: ReportActivityProps) {
  const [activity, setActivity] = useState<IssueActivityResponse | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let ignore = false
    const load = async () => {
      setLoadError(null)
      try {
        const data = await getIssueActivity(issueId)
        if (!ignore) setActivity(data)
      } catch (err) {
        if (!ignore) setLoadError(err instanceof Error ? err.message : "Could not load the updates for this report.")
      }
    }
    load()
    return () => {
      ignore = true
    }
  }, [issueId, reloadKey])

  return (
    <Card as="section" className={styles.panel} aria-labelledby="report-updates-heading">
      <h2 id="report-updates-heading" className={styles.heading}>
        Updates
      </h2>

      {loadError && (
        <Alert tone="error" title="We couldn’t load the updates">
          {loadError}
        </Alert>
      )}

      {activity === null && !loadError && (
        <p className="text-muted" role="status">
          Loading updates…
        </p>
      )}

      {activity && (
        <>
          <h3 className={styles.subheading}>Status history</h3>
          {activity.statusHistory.length === 0 ? (
            <p className="text-muted">No status changes yet.</p>
          ) : (
            <ol className={styles.timeline}>
              {activity.statusHistory.map((event) => (
                <li key={event.id} className={styles.event}>
                  <p className={styles.transition}>
                    <Badge tone={getStatusMeta(event.fromStatus).tone}>{getStatusMeta(event.fromStatus).label}</Badge>
                    <span aria-hidden="true"> → </span>
                    <span className="visually-hidden"> to </span>
                    <Badge tone={getStatusMeta(event.toStatus).tone}>{getStatusMeta(event.toStatus).label}</Badge>
                  </p>
                  <p className={styles.meta}>
                    {event.via === "request" ? "Approved resident request by " : "Changed by "}
                    {event.changedByName} · {formatDate(event.createdAt)}
                  </p>
                </li>
              ))}
            </ol>
          )}

          <h3 className={styles.subheading}>Staff notes</h3>
          {activity.comments.length === 0 ? (
            <p className="text-muted">No staff notes yet.</p>
          ) : (
            <ul className={styles.notes}>
              {activity.comments.map((comment) => (
                <li key={comment.id} className={styles.note}>
                  <p className={styles.body}>{comment.body}</p>
                  <p className={styles.meta}>
                    {comment.authorName} · {formatDate(comment.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}

          {isStaff && <StaffNoteForm issueId={issueId} onAdded={() => setReloadKey((key) => key + 1)} />}
        </>
      )}
    </Card>
  )
}

type StaffNoteFormProps = {
  issueId: number
  onAdded: (comment: StaffComment) => void
}

function StaffNoteForm({ issueId, onAdded }: StaffNoteFormProps) {
  const [text, setText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [savedNote, setSavedNote] = useState(false)
  const formId = useId()

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const body = text.trim()
    setSavedNote(false)
    setSubmitError(null)
    if (!body) {
      setError("Write a note before adding it.")
      focusFirstInvalidField(event.currentTarget)
      return
    }
    setError(null)
    setSaving(true)
    try {
      const comment = await addStaffComment(issueId, body)
      setText("")
      setSavedNote(true)
      onAdded(comment)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not add the note. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate aria-labelledby={`${formId}-title`}>
      <h3 id={`${formId}-title`} className={styles.subheading}>
        Add a staff note
      </h3>
      <p className={styles.help}>Notes are visible to the person who submitted the report and everyone who can see it.</p>

      {submitError && (
        <Alert tone="error" title="The note wasn’t added">
          {submitError}
        </Alert>
      )}
      {savedNote && <Alert tone="success">Note added.</Alert>}

      <FormField label="Note" error={error} hint={`${text.trim().length} of ${COMMENT_MAX} characters`}>
        {(props) => (
          <Textarea
            rows={3}
            maxLength={COMMENT_MAX}
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setError(null)
            }}
            {...props}
          />
        )}
      </FormField>

      <div>
        <Button type="submit" disabled={saving}>
          {saving ? "Adding…" : "Add note"}
        </Button>
      </div>
    </form>
  )
}
