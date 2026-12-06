import { del, get, patch, post } from "./client"
import type { IssueStatus } from "../constants/issueOptions"

export type StatusRequestState = "pending" | "approved" | "declined" | "withdrawn"

export type StatusRequest = {
  id: number
  issueId: number
  requestedStatus: IssueStatus
  note: string
  state: StatusRequestState
  decisionNote: string | null
  decidedAt: string | null
  createdAt: string
  /** "Dana T." - the first name and last initial only */
  requesterName: string
  /** Only in the staff queue, where it links to the report */
  issue?: { id: number; title: string; status: IssueStatus } | null
}

type ListResponse = { message: string; statusRequests: StatusRequest[] }
type OneResponse = { message: string; statusRequest: StatusRequest }

// The owner or staff only. Other residents get a 403.
export const getIssueStatusRequests = async (issueId: number | string): Promise<StatusRequest[]> => {
  const data = await get<ListResponse>(`/issues/${issueId}/status-requests`)
  return data.statusRequests
}

// Residents ask for Resolved (from Submitted or In progress), or to reopen (from Resolved or Closed)
export const createStatusRequest = async (
  issueId: number | string,
  requestedStatus: IssueStatus,
  note: string,
): Promise<StatusRequest> => {
  const data = await post<OneResponse>(`/issues/${issueId}/status-requests`, { requestedStatus, note })
  return data.statusRequest
}

export const withdrawStatusRequest = async (issueId: number | string, requestId: number): Promise<StatusRequest> => {
  const data = await del<OneResponse>(`/issues/${issueId}/status-requests/${requestId}`)
  return data.statusRequest
}

// Staff only: every request still waiting for a decision, oldest first
export const getPendingStatusRequests = async (): Promise<StatusRequest[]> => {
  const data = await get<ListResponse>("/status-requests")
  return data.statusRequests
}

// Staff only. Approve changes the report's status. Decline needs a reason.
export const decideStatusRequest = async (
  requestId: number,
  decision: "approve" | "decline",
  decisionNote?: string,
): Promise<StatusRequest> => {
  const data = await patch<OneResponse>(`/status-requests/${requestId}`, { decision, decisionNote })
  return data.statusRequest
}
