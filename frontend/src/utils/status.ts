import type { BadgeTone } from "../components/ui/Badge"
import type { IssueStatus } from "../constants/issueOptions"
import { formatLabel } from "./format"

// How each backend status is shown to people. The backend value "open" is shown as "Submitted".
export const STATUS_META: Record<IssueStatus, { label: string; tone: BadgeTone }> = {
  open: { label: "Submitted", tone: "warning" },
  in_progress: { label: "In progress", tone: "info" },
  resolved: { label: "Resolved", tone: "success" },
  closed: { label: "Closed", tone: "neutral" },
}

// Safe for any string: an unexpected status from the API still gets a readable label
export const getStatusMeta = (status: string): { label: string; tone: BadgeTone } =>
  STATUS_META[status as IssueStatus] ?? { label: formatLabel(status), tone: "neutral" }
