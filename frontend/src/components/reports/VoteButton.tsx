import { useState } from "react"
import { unvoteIssue, voteIssue } from "../../api/issues"
import type { Issue } from "../../types/models"
import { Button } from "../ui/Button"
import Icon from "../ui/Icon"
import styles from "./VoteButton.module.css"

type VoteButtonProps = {
  issue: Issue
  /** Called with the updated issue (new vote total and votedByMe) after the server accepts the change */
  onChange: (issue: Issue) => void
}

// Vote / unvote toggle for a report that belongs to someone else. aria-pressed tells screen readers whether you voted.
// Never render this for your own report: the server refuses those votes.
export default function VoteButton({ issue, onChange }: VoteButtonProps) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const voted = issue.votedByMe

  const handleClick = async () => {
    setPending(true)
    setError(null)
    try {
      const data = voted ? await unvoteIssue(String(issue.id)) : await voteIssue(String(issue.id))
      onChange(data.issue)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update your vote. Please try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <div className={styles.wrap}>
      <Button variant="secondary" size="sm" aria-pressed={voted} disabled={pending} onClick={handleClick}>
        <Icon name="thumbsUp" size={16} />
        {voted ? "Voted" : "Vote"}
        <span className={styles.count}>
          {issue.votes}
          <span className="visually-hidden"> {issue.votes === 1 ? "vote" : "votes"}</span>
        </span>
      </Button>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
