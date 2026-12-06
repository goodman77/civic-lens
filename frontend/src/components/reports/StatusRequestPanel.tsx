import { useEffect, useState, type FormEvent } from "react"
import {
  createStatusRequest,
  getIssueStatusRequests,
  withdrawStatusRequest,
  type StatusRequest,
} from "../../api/statusRequests"
import type { IssueStatus } from "../../constants/issueOptions"
import type { Issue } from "../../types/models"
import { formatDate } from "../../utils/format"
import { focusFirstInvalidField } from "../../utils/focus"
import { REQUEST_NOTE_MAX, REQUEST_NOTE_MIN, requestOptionsFor } from "../../utils/statusRequests"
import { STATUS_META } from "../../utils/status"
import Alert from "../ui/Alert"
import { Button } from "../ui/Button"
import Card from "../ui/Card"
import { FormField, Select, Textarea } from "../ui/FormField"
import styles from "./StatusRequestPanel.module.css"

type StatusRequestPanelProps = {
  issue: Issue
}

// Shown to the person who submitted the report. They can ask staff to change its status, but cannot change it themselves.
export default function StatusRequestPanel({ issue }: StatusRequestPanelProps) {
  const options = requestOptionsFor(issue.status)

  const [requests, setRequests] = useState<StatusRequest[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [choice, setChoice] = useState<IssueStatus | null>(null)
  const [note, setNote] = useState("")
  const [noteError, setNoteError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let ignore = false
    const load = async () => {
      setLoadError(null)
      try {
        const list = await getIssueStatusRequests(issue.id)
        if (!ignore) setRequests(list)
      } catch (err) {
        if (!ignore) setLoadError(err instanceof Error ? err.message : "Could not load your requests.")
      }
    }
    load()
    return () => {
      ignore = true
    }
  }, [issue.id, reloadKey])

  // The list is newest first. Withdrawn requests are not news, so only the latest decided one is shown.
  const pending = requests?.find((request) => request.state === "pending") ?? null
  const latest = requests?.[0] ?? null
  const latestDecided = latest && (latest.state === "approved" || latest.state === "declined") ? latest : null

  // If the report's status changed since the form loaded, the first valid option is used
  const selected = options.find((option) => option.value === choice)?.value ?? options[0]?.value ?? null

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitError(null)
    setSent(false)
    const trimmed = note.trim()
    if (trimmed.length < REQUEST_NOTE_MIN || trimmed.length > REQUEST_NOTE_MAX) {
      setNoteError(`Explain why in ${REQUEST_NOTE_MIN} to ${REQUEST_NOTE_MAX} characters.`)
      focusFirstInvalidField(event.currentTarget)
      return
    }
    if (!selected) return
    setBusy(true)
    try {
      await createStatusRequest(issue.id, selected, trimmed)
      setNote("")
      setNoteError(null)
      setSent(true)
      setReloadKey((current) => current + 1)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not send your request. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  const handleWithdraw = async () => {
    if (!pending) return
    setBusy(true)
    setSubmitError(null)
    try {
      await withdrawStatusRequest(issue.id, pending.id)
      setSent(false)
      setReloadKey((current) => current + 1)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not withdraw your request. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card as="section" className={styles.panel}>
      <h2 className={styles.heading}>Ask staff to change the status</h2>
      <p className={styles.help}>
        Only staff can change a report’s status. Explain what you noticed, and they will decide.
      </p>

      {loadError && (
        <Alert tone="error" title="We couldn’t load your requests">
          {loadError}
        </Alert>
      )}

      {latestDecided?.state === "declined" && (
        <Alert tone="warning" title="Staff declined your last request">
          {latestDecided.decisionNote}
        </Alert>
      )}
      {latestDecided?.state === "approved" && (
        <Alert tone="success" title="Staff approved your last request">
          The status is now {STATUS_META[issue.status as IssueStatus]?.label ?? issue.status}.
        </Alert>
      )}

      {sent && (
        <Alert tone="success" title="Request sent to staff">
          You’ll see the decision here once staff have looked at it.
        </Alert>
      )}

      {submitError && (
        <Alert tone="error" title="Your request wasn’t sent">
          {submitError}
        </Alert>
      )}

      {requests === null && !loadError && (
        <p className="text-muted" role="status">
          Loading your requests…
        </p>
      )}

      {pending && (
        <div className={styles.pending}>
          <p>
            Your request to set this to <strong>{STATUS_META[pending.requestedStatus].label}</strong> from{" "}
            {formatDate(pending.createdAt)} is waiting for staff.
          </p>
          <div>
            <Button variant="secondary" onClick={handleWithdraw} disabled={busy}>
              {busy ? "Withdrawing…" : "Withdraw request"}
            </Button>
          </div>
        </div>
      )}

      {requests !== null && !pending && options.length > 0 && (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <FormField label="Ask staff to" required>
            {(props) => (
              <Select value={selected ?? ""} onChange={(event) => setChoice(event.target.value as IssueStatus)} {...props}>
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
                rows={4}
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

          <div>
            <Button type="submit" disabled={busy}>
              {busy ? "Sending…" : "Send to staff"}
            </Button>
          </div>
        </form>
      )}
    </Card>
  )
}
