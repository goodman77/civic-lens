import { useId, useState } from "react"
import { updateIssueStatus } from "../../api/issues"
import { ISSUE_STATUSES, type IssueStatus } from "../../constants/issueOptions"
import type { Issue } from "../../types/models"
import { STATUS_META } from "../../utils/status"
import { Select } from "../ui/FormField"
import styles from "./RowStatusSelect.module.css"

type RowStatusSelectProps = {
  issue: Issue
  /** Called with the saved report and the status it had before, so the list can keep its counts right */
  onChange: (issue: Issue, previousStatus: string) => void
}

// Staff only (the list decides who sees it). Replaces the status badge on a row and saves as soon as a status is picked.
// The server checks the role again, so hiding this from residents is a convenience, not the protection.
export default function RowStatusSelect({ issue, onChange }: RowStatusSelectProps) {
  const messageId = useId()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedLabel, setSavedLabel] = useState<string | null>(null)

  const handleChange = async (next: IssueStatus) => {
    if (next === issue.status) return
    const previous = issue.status
    setSaving(true)
    setError(null)
    setSavedLabel(null)
    try {
      const data = await updateIssueStatus(String(issue.id), next)
      onChange(data.issue, previous)
      setSavedLabel(STATUS_META[next].label)
    } catch (err) {
      // The select is controlled by issue.status, so it falls back to the saved value
      setError(err instanceof Error ? err.message : "Could not update the status. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={styles.wrap}>
      <Select
        className={styles.select}
        aria-label={`Status of ${issue.title}`}
        aria-describedby={error ? messageId : undefined}
        value={issue.status}
        disabled={saving}
        onChange={(event) => handleChange(event.target.value as IssueStatus)}
      >
        {ISSUE_STATUSES.map((status) => (
          <option key={status} value={status}>
            {STATUS_META[status].label}
          </option>
        ))}
      </Select>
      {error && (
        <p id={messageId} className={styles.error} role="alert">
          {error}
        </p>
      )}
      <span className="visually-hidden" role="status">
        {savedLabel ? `Status changed to ${savedLabel}` : ""}
      </span>
    </div>
  )
}
