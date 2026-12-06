// Must match backend/src/constants/issueOptions.js
export const ISSUE_CATEGORIES = [
  "pothole",
  "streetlight",
  "graffiti",
  "unsafe_intersection",
  "abandoned_property",
  "other",
] as const

export type IssueCategory = (typeof ISSUE_CATEGORIES)[number]

export const ISSUE_STATUSES = ["open", "in_progress", "resolved", "closed"] as const

export type IssueStatus = (typeof ISSUE_STATUSES)[number]

// Same limits the backend enforces (helpers/issueValidation.js)
export const TITLE_MAX_LENGTH = 100
export const DESCRIPTION_MAX_LENGTH = 1000
