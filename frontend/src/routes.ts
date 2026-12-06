// Central list of app paths so links stay consistent
export const ROUTES = {
  home: "/",
  about: "/about",
  contact: "/contact",
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  // Signed-in area
  dashboard: "/dashboard",
  reports: "/reports",
  newReport: "/reports/new",
  report: (id: number | string) => `/reports/${id}`,
  // My reports with one status already selected, for example "open" or "resolved"
  reportsWithStatus: (status: string) => `/reports?status=${encodeURIComponent(status)}`,
  community: "/community",
  // Staff only: residents' requests to change a report's status
  statusRequests: "/requests",
  // Staff only: every account, with its role and report count (read-only)
  staffUsers: "/users",
  settings: "/settings",
} as const
