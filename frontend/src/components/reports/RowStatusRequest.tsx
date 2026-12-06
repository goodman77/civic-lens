import { useState, type FormEvent } from "react"
import { createStatusRequest } from "../../api/statusRequests"
import type { IssueStatus } from "../../constants/issueOptions"
import type { Issue } from "../../types/models"
import { focusFirstInvalidField } from "../../utils/focus"
import { REQUEST_NOTE_MAX, REQUEST_NOTE_MIN, requestOptionsFor } from "../../utils/statusRequests"
import { Button } from "../ui/Button"
import { FormField, Select, Textarea } from "../ui/FormField"
import styles from "./RowStatusRequest.module.css"

type RowStatusRequestProps = {
  issue: Issue
}

// The submitter's control on a My reports row. It asks staff to resolve or reopen the report. Nothing changes until staff decide.
// The parent gives this a key built from the status and the pending flag, so it starts fresh whenever the list reloads.
export default function RowStatusRequest({ issue }: RowStatusRequestProps) {
  const options = requestOptionsFor(issue.status)

  const [open, setOpen] = useState(false)
  const [waiting, setWaiting] = useState(issue.hasPendingStatusRequest === true)
  const [choice, setChoice] = useState<IssueStatus | null>(null)
  const [note, setNote] = useState("")
  const [noteError, setNoteError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (options.length === 0) return null

  // If the report's status changed since the form opened, the first valid option is used
  const selected = options.find((option) => option.value === choice)?.value ?? options[0].value
  const askLabel = options[0].value === "resolved" ? "Ask staff to resolve" : "Ask staff to reopen"

  const closeForm = () => {
    setOpen(false)
    setNoteError(null)
    setSubmitError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitError(null)
    const trimmed = note.trim()
    if (trimmed.length < REQUEST_NOTE_MIN || trimmed.length > REQUEST_NOTE_MAX) {
      setNoteError(`Explain why in ${REQUEST_NOTE_MIN} to ${REQUEST_NOTE_MAX} characters.`)
      focusFirstInvalidField(event.currentTarget)
      return
    }
    setBusy(true)
    try {
      await createStatusRequest(issue.id, selected, trimmed)
      setWaiting(true)
      setOpen(false)
      setNote("")
      setNoteError(null)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not send your request. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  if (waiting) {
    return (
      <p className={styles.waiting} role="status">
        Waiting for staff to decide on your request
      </p>
    )
  }

  if (!open) {
    return (
      <div className={styles.bar}>
        <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
          {askLabel}
        </Button>
      </div>
    )
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate aria-label={`${askLabel} for ${issue.title}`}>
      <FormField label="Ask staff to" required>
        {(props) => (
          <Select value={selected} onChange={(event) => setChoice(event.target.value as IssueStatus)} {...props}>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        )}
      </FormField>

      <FormField
        label="Why"
        required
        error={noteError}
        hint={`${REQUEST_NOTE_MIN} to ${REQUEST_NOTE_MAX} characters`}
      >
        {(props) => (
          <Textarea
            rows={3}
            maxLength={REQUEST_NOTE_MAX}
            value={note}
            onChange={(event) => {
              setNote(event.target.value)
              setNoteError(null)
            }}
            {...props}
          />
        )}
      </FormField>

      {submitError && (
        <p className={styles.error} role="alert">
          {submitError}
        </p>
      )}

      <div className={styles.buttons}>
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? "Sending…" : "Send to staff"}
        </Button>
        <Button variant="secondary" size="sm" onClick={closeForm} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
