import type { IssueStatus } from "../constants/issueOptions"

// Shapes match what the backend actually returns (see auth.controller.js and issue model)
/** Residents report and vote. Staff can also change the status of any report. Admins can do what staff do, and also create accounts and change roles. */
export type UserRole = "resident" | "staff" | "admin"

export type User = {
	id: number
	first_name: string
	last_name: string
	email: string
	role: UserRole
	createdAt: string
	updatedAt: string
}

/** One row on the staff Users page (GET /staff/users). Never includes a password. */
export type StaffUser = {
	id: number
	first_name: string
	last_name: string
	email: string
	role: UserRole
	createdAt: string
	reportCount: number
}

/** Totals across every account, not only the page shown (GET /staff/users). */
export type StaffUserCounts = {
	all: number
	resident: number
	staff: number
	admin: number
}

export type Issue = {
	id: number
	/** The user who created the issue */
	userId: number
	title: string
	description: string
	category: string
	/** The name people see, such as "Dog waste". The slug stays in category. */
	categoryLabel: string
	status: string
	votes: number
	/** Who submitted it, shortened by the server to first name and last initial, like "Dana T." */
	authorName: string
	/** Whether the signed-in user has voted for it (always false for their own issues) */
	votedByMe: boolean
	/** In the list: true when the submitter has a status request waiting for staff. Always false for other residents. */
	hasPendingStatusRequest?: boolean
	/** Whether the report has a photo. Fetch the photo itself with GET /issues/:id/photo. */
	hasPhoto: boolean
	createdAt: string
	updatedAt: string
}

// Fields the client sends when creating or updating an issue
// What a resident sends. The status is not included: new reports start as "open" and only staff change it.
// photo: a data URL to save or replace it, null to remove it on an edit, or left out to keep the current photo.
export type NewIssue = {
	title: string
	description: string
	category: string
	photo?: string | null
}

/** One change in a report's status, oldest first in the activity list */
export type StatusEvent = {
	id: number
	fromStatus: string
	toStatus: string
	/** "staff" when staff changed it directly, "request" when staff approved a resident's request */
	via: "staff" | "request"
	/** "Sam S." or "A former staff member" */
	changedByName: string
	createdAt: string
}

/** A note staff added to a report */
export type StaffComment = {
	id: number
	body: string
	authorName: string
	createdAt: string
}

export type IssueActivityResponse = {
	message: string
	statusHistory: StatusEvent[]
	comments: StaffComment[]
}

/** Staff overview counts. Every status is always present, even at zero. */
export type StaffSummary = {
	message: string
	counts: Record<IssueStatus, number> & { all: number }
	pendingRequests: number
	newThisWeek: number
	recent: { id: number; title: string; status: string; createdAt: string; authorName: string }[]
}

export type MessageResponse = { message: string }
/** How many issues have each status, for the current search / "mine" scope (not narrowed by the status filter) */
export type IssueCounts = Record<IssueStatus, number> & { all: number }
/** total = issues matching every filter; hasMore = another page exists after this one */
export type Pagination = { page: number; limit: number | null; total: number; hasMore: boolean }
export type IssuesResponse = { message: string; issues: Issue[]; pagination: Pagination; counts: IssueCounts }
export type IssueResponse = { message: string; issue: Issue }
export type LoginResponse = { message: string; token: string }
export type RegisterResponse = { message: string; user: User; token: string }
export type MeResponse = { message: string; user: User }
