import { get } from "./client"
import type { StaffSummary, StaffUser, StaffUserCounts } from "../types/models"

// Staff only. Counts by status, requests waiting for a decision, reports this week, and the newest reports.
export const getStaffSummary = async (): Promise<StaffSummary> => {
  return get<StaffSummary>("/staff/summary")
}

export type StaffUsersPage = {
  message: string
  users: StaffUser[]
  pagination: { page: number; limit: number; total: number; hasMore: boolean }
  counts: StaffUserCounts
}

// Staff only. One page of accounts (20 at a time by default), with its role and report count.
export const getStaffUsers = async (params: { page?: number; limit?: number } = {}): Promise<StaffUsersPage> => {
  const query = new URLSearchParams()
  if (params.page !== undefined) query.set("page", String(params.page))
  if (params.limit !== undefined) query.set("limit", String(params.limit))
  const queryString = query.toString()
  return get<StaffUsersPage>(queryString ? `/staff/users?${queryString}` : "/staff/users")
}
