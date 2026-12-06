import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { deleteIssue } from "../../api/issues"
import { ROUTES } from "../../routes"
import type { Issue } from "../../types/models"
import { cx } from "../../utils/classNames"
import { formatLabel, formatRelativeDate } from "../../utils/format"
import { getStatusMeta } from "../../utils/status"
import Badge from "../ui/Badge"
import { Button } from "../ui/Button"
import ReportPhoto from "../reports/ReportPhoto"
import RowStatusRequest from "../reports/RowStatusRequest"
import RowStatusSelect from "../reports/RowStatusSelect"
import { requestOptionsFor } from "../../utils/statusRequests"
import Icon from "../ui/Icon"
import styles from "./ReportList.module.css"

type ReportListProps = {
  issues: Issue[]
  /** Edit and delete icons on each row. Used on My reports, where every row belongs to the signed-in user. */
  manageable?: boolean
  /** Called after a report is deleted, so the list can reload */
  onDeleted?: (issue: Issue) => void
  /** Staff get a status picker on each row instead of the status badge */
  canChangeStatus?: boolean
  /** Called after staff change a status. previousStatus is what it was before. */
  onStatusChange?: (issue: Issue, previousStatus: string) => void
}

// Compact list of reports: title, category and age, with the status on the right
export default function ReportList({
  issues,
  manageable = false,
  onDeleted,
  canChangeStatus = false,
  onStatusChange,
}: ReportListProps) {
  return (
    <ul className={styles.list}>
      {issues.map((issue) => (
        <ReportRow
          key={issue.id}
          issue={issue}
          manageable={manageable}
          onDeleted={onDeleted}
          canChangeStatus={canChangeStatus}
          onStatusChange={onStatusChange}
        />
      ))}
    </ul>
  )
}

function ReportRow({
  issue,
  manageable,
  onDeleted,
  canChangeStatus,
  onStatusChange,
}: {
  issue: Issue
  manageable: boolean
  onDeleted?: (issue: Issue) => void
  canChangeStatus: boolean
  onStatusChange?: (issue: Issue, previousStatus: string) => void
}) {
  const status = getStatusMeta(issue.status)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const confirmRef = useRef<HTMLDivElement>(null)

  // Move focus into the confirmation, onto "Keep report", so a keypress doesn't delete by accident
  useEffect(() => {
    if (confirming) confirmRef.current?.querySelector("button")?.focus()
  }, [confirming])

  const handleDelete = async () => {
    setDeleting(true)
    setError(null)
    try {
      await deleteIssue(String(issue.id))
      onDeleted?.(issue)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete this report. Please try again.")
      setDeleting(false)
    }
  }

  return (
    <li className={styles.item}>
      <div className={styles.main}>
        <Link to={ROUTES.report(issue.id)} className={styles.title}>
          {issue.title}
        </Link>
        <p className={styles.meta}>
          {issue.categoryLabel || formatLabel(issue.category)} · {formatRelativeDate(issue.createdAt)}
        </p>
        {issue.hasPhoto && (
          <p className={styles.photo}>
            <ReportPhoto issueId={issue.id} title={issue.title} />
          </p>
        )}
      </div>

      <div className={styles.side}>
        {canChangeStatus && onStatusChange ? (
          <RowStatusSelect issue={issue} onChange={onStatusChange} />
        ) : (
          <Badge tone={status.tone}>{status.label}</Badge>
        )}

        {manageable && !confirming && (
          <div className={styles.actions}>
            <Link
              to={ROUTES.report(issue.id)}
              state={{ editing: true }}
              className={styles.iconButton}
              aria-label={`Edit ${issue.title}`}
            >
              <Icon name="pencil" size={18} />
            </Link>
            <button
              type="button"
              className={cx(styles.iconButton, styles.delete)}
              aria-label={`Delete ${issue.title}`}
              onClick={() => setConfirming(true)}
            >
              <Icon name="trash" size={18} />
            </button>
          </div>
        )}
      </div>

      {/* Residents ask staff about their own reports. Staff change the status directly, so they don't need this. */}
      {manageable && !confirming && !canChangeStatus && requestOptionsFor(issue.status).length > 0 && (
        <RowStatusRequest
          key={`${issue.status}-${issue.hasPendingStatusRequest ? "waiting" : "idle"}`}
          issue={issue}
        />
      )}

      {manageable && confirming && (
        <div ref={confirmRef} className={styles.confirm} role="group" aria-label={`Confirm deleting ${issue.title}`}>
          <p className={styles.confirmText}>Delete this report? This can’t be undone.</p>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          <div className={styles.confirmButtons}>
            <Button variant="secondary" size="sm" onClick={() => setConfirming(false)} disabled={deleting}>
              Keep report
            </Button>
            <Button variant="danger" size="sm" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Yes, delete report"}
            </Button>
          </div>
        </div>
      )}
    </li>
  )
}
