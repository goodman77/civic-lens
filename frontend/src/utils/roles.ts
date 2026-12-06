import type { UserRole } from "../types/models"

/** Staff tools are open to staff and admins. The server checks the role again on every request. */
export function isStaffRole(role: UserRole | undefined): boolean {
  return role === "staff" || role === "admin"
}

export function isAdminRole(role: UserRole | undefined): boolean {
  return role === "admin"
}

/** The name shown to people, for example in a badge or on the Settings page. */
export function roleLabel(role: UserRole): string {
  if (role === "admin") return "Admin"
  if (role === "staff") return "Staff"
  return "Resident"
}
