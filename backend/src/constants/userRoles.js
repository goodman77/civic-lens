// Residents report and vote. Staff can also change the status of any report.
// Admins can do everything staff can, and also create accounts and move people between resident and staff.
// New accounts are always residents. An admin is never made through the API: use the seeder or
// `npm run make-staff -- email --admin` (see scripts/make-staff.js).
const ROLES = ["resident", "staff", "admin"]
const RESIDENT = "resident"
const STAFF = "staff"
const ADMIN = "admin"

// The roles an admin may give someone through the API. "admin" is deliberately not in this list.
const GRANTABLE_ROLES = [RESIDENT, STAFF]

// Staff tools (changing statuses, notes, requests, categories, the Users list) are open to staff and admins
const isStaffRole = (role) => role === STAFF || role === ADMIN

module.exports = { ROLES, RESIDENT, STAFF, ADMIN, GRANTABLE_ROLES, isStaffRole }
