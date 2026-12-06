import type { IssueStatus } from "../constants/issueOptions"
import { STATUS_META } from "./status"

// Same rules as backend/src/helpers/statusRequestRules.js. The server checks them again.
export const REQUEST_NOTE_MIN = 10
export const REQUEST_NOTE_MAX = 500

export type RequestOption = { value: IssueStatus; label: string }

const ACTIVE = ["open", "in_progress"]
const FINISHED = ["resolved", "closed"]

// What a resident may ask for, given the report's current status.
// Submitted or In progress: mark as Resolved. Resolved or Closed: reopen as Submitted or In progress.
export function requestOptionsFor(status: string): RequestOption[] {
  if (ACTIVE.includes(status)) {
    return [{ value: "resolved", label: `Mark as ${STATUS_META.resolved.label}` }]
  }
  if (FINISHED.includes(status)) {
    return [
      { value: "open", label: `Reopen as ${STATUS_META.open.label}` },
      { value: "in_progress", label: `Reopen as ${STATUS_META.in_progress.label}` },
    ]
  }
  return []
}
