import { ISSUE_STATUSES, type IssueStatus } from "../../constants/issueOptions"
import { STATUS_META } from "../../utils/status"
import styles from "./StatusBreakdown.module.css"

type StatusBreakdownProps = {
  counts: Record<IssueStatus, number>
  total: number
}

// Bar chart of reports by status. Every row also states its numbers in text,
// so the meaning never depends on color or on seeing the bars.
export default function StatusBreakdown({ counts, total }: StatusBreakdownProps) {
  if (total === 0) {
    return <p className={styles.empty}>No reports yet. Once you submit one, its progress shows up here.</p>
  }

  return (
    <ul className={styles.list}>
      {ISSUE_STATUSES.map((status) => {
        const count = counts[status]
        const percent = Math.round((count / total) * 100)
        return (
          <li key={status} className={styles.row}>
            <div className={styles.labels}>
              <span className={styles.name}>{STATUS_META[status].label}</span>
              <span className={styles.numbers}>
                {count} <span className={styles.percent}>({percent}%)</span>
              </span>
            </div>
            <div className={styles.track} aria-hidden="true">
              <div className={styles.fill} data-status={status} style={{ width: `${percent}%` }} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
