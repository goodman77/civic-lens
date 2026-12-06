import { useId, useState, type FormEvent } from "react"
import { updateIssueStatus } from "../../api/issues"
import { ISSUE_STATUSES, type IssueStatus } from "../../constants/issueOptions"
import type { Issue } from "../../types/models"
import { STATUS_META } from "../../utils/status"
import Alert from "../ui/Alert"
import { Button } from "../ui/Button"
import { Select } from "../ui/FormField"
import styles from "./StaffStatusPanel.module.css"

type StaffStatusPanelProps = {
  issue: Issue
  onChange: (issue: Issue) => void
}

// Shown to staff only (the page decides). Lets them move any report to another status.
// The server checks the role again, so hiding this from residents is a convenience, not the protection.
export default function StaffStatusPanel({ issue, onChange }: StaffStatusPanelProps) {
  const selectId = useId()
  const [choice, setChoice] = useState<IssueStatus>(issue.status as IssueStatus)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedLabel, setSavedLabel] = useState<string | null>(null)

  const unchanged = choice === issue.status

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (unchanged) return
    setSaving(true)
    setError(null)
    setSavedLabel(null)
    try {
      const data = await updateIssueStatus(String(issue.id), choice)
      onChange(data.issue)
      setSavedLabel(STATUS_META[choice].label)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the status. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={styles.panel} aria-labelledby={`${selectId}-heading`}>
      <h2 id={`${selectId}-heading`} className={styles.heading}>
        Staff tools
      </h2>
      <p className={styles.help}>Change how far along this report is. The person who submitted it will see the new status.</p>

      {error && (
        <Alert tone="error" title="The status wasn’t changed">
          {error}
        </Alert>
      )}
      {savedLabel && (
        <Alert tone="success">
          Status changed to <strong>{savedLabel}</strong>.
        </Alert>
      )}

      <form className={styles.form} onSubmit={handleSubmit}>
        <label htmlFor={selectId} className={styles.label}>
          Report status
        </label>
        <Select
          id={selectId}
          value={choice}
          onChange={(event) => {
            setChoice(event.target.value as IssueStatus)
            setSavedLabel(null)
          }}
        >
          {ISSUE_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_META[status].label}
            </option>
          ))}
        </Select>
        <Button type="submit" disabled={saving || unchanged}>
          {saving ? "Saving…" : "Update status"}
        </Button>
      </form>
    </section>
  )
}
