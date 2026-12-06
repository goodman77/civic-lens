import { patch, post } from "./client"
import type { StaffUser } from "../types/models"

/** The roles an admin can give. Admins are never made in the app. */
export type GrantableRole = "resident" | "staff"

export type NewAccount = {
  first_name: string
  last_name: string
  email: string
  /** A temporary password the admin chose and shares. The person can change it in Settings. */
  password: string
  role: GrantableRole
}

type AccountResponse = { message: string; user: StaffUser }

// Admin only. Creates an account with a temporary password.
export const createAccount = async (account: NewAccount): Promise<AccountResponse> => {
  return post<AccountResponse>("/admin/users", account)
}

// Admin only. Moves an account between resident and staff. It takes effect on their next request.
export const changeAccountRole = async (id: number, role: GrantableRole): Promise<AccountResponse> => {
  return patch<AccountResponse>(`/admin/users/${id}/role`, { role })
}
