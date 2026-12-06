import { Link } from "react-router-dom"
import { ROUTES } from "../../routes"
import type { Issue } from "../../types/models"
import { cx } from "../../utils/classNames"
import { formatLabel, formatRelativeDate } from "../../utils/format"
import { getStatusMeta } from "../../utils/status"
import Badge from "../ui/Badge"
import Icon from "../ui/Icon"
import ReportPhoto from "./ReportPhoto"
import RowStatusSelect from "./RowStatusSelect"
import VoteButton from "./VoteButton"
import styles from "./CommunityReportList.module.css"

type CommunityReportListProps = {
  issues: Issue[]
  /** Used to tell your own reports apart: those show a vote count instead of a Vote button */
  currentUserId: number
  /** previousStatus is only given when staff changed the status */
  onIssueChange: (issue: Issue, previousStatus?: string) => void
  /** Staff get a status picker on every row instead of the status badge */
  canChangeStatus?: boolean
}

// Everyone's reports: who submitted each one, its status, and a Vote button on reports that are not yours
export default function CommunityReportList({
  issues,
  currentUserId,
  onIssueChange,
  canChangeStatus = false,
}: CommunityReportListProps) {
  return (
    <ul className={styles.list}>
      {issues.map((issue) => {
        const status = getStatusMeta(issue.status)
        const mine = issue.userId === currentUserId
        return (
          <li key={issue.id} className={cx(styles.item, mine && styles.mine)}>
            <div className={styles.main}>
              <div className={styles.titleRow}>
                <Link to={ROUTES.report(issue.id)} className={styles.title}>
                  {issue.title}
                </Link>
                {/* Text as well as color, so your reports stand out without relying on the tint */}
                {mine && <Badge tone="accent">Your report</Badge>}
              </div>
              <p className={styles.meta}>
                By {mine ? "you" : issue.authorName} · {issue.categoryLabel || formatLabel(issue.category)} · {formatRelativeDate(issue.createdAt)}
              </p>
              {issue.hasPhoto && (
                <p className={styles.photo}>
                  <ReportPhoto issueId={issue.id} title={issue.title} />
                </p>
              )}
            </div>

            <div className={styles.side}>
              {canChangeStatus ? (
                <RowStatusSelect issue={issue} onChange={onIssueChange} />
              ) : (
                <Badge tone={status.tone}>{status.label}</Badge>
              )}
              {mine ? (
                <span className={styles.ownVotes}>
                  <Icon name="thumbsUp" size={16} />
                  {issue.votes}
                  <span className="visually-hidden"> {issue.votes === 1 ? "vote" : "votes"} on your report</span>
                </span>
              ) : (
                <VoteButton issue={issue} onChange={onIssueChange} />
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
