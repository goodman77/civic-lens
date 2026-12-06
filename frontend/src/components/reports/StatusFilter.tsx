import { ISSUE_STATUSES, type IssueStatus } from "../../constants/issueOptions"
import { cx } from "../../utils/classNames"
import { STATUS_META } from "../../utils/status"
import styles from "./StatusFilter.module.css"

export type StatusFilterValue = IssueStatus | "all"

type StatusFilterProps = {
  value: StatusFilterValue
  counts: Record<IssueStatus, number> & { all: number }
  onChange: (value: StatusFilterValue) => void
}

// Toggle buttons that narrow the report list by status. aria-pressed tells screen readers which one is active.
export default function StatusFilter({ value, counts, onChange }: StatusFilterProps) {
  const options: StatusFilterValue[] = ["all", ...ISSUE_STATUSES]

  return (
    <div className={styles.group} role="group" aria-label="Filter reports by status">
      {options.map((option) => {
        const label = option === "all" ? "All" : STATUS_META[option].label
        const pressed = value === option
        return (
          <button
            key={option}
            type="button"
            aria-pressed={pressed}
            className={cx(styles.chip, pressed && styles.active)}
            onClick={() => onChange(option)}
          >
            {label}
            <span className={styles.count}>{counts[option]}</span>
          </button>
        )
      })}
    </div>
  )
}
