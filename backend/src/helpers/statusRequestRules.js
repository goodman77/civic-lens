// The rules for asking a report's status to change. Residents can only ask for these moves:
//   Submitted or In progress  ->  Resolved          ("it's fixed")
//   Resolved or Closed        ->  Submitted or In progress   ("reopen it")
// Staff can still set any status directly (PATCH /issues/:id/status). These rules are only for residents' requests.

const NOTE_MIN = 10
const NOTE_MAX = 500

const ACTIVE_STATUSES = ["open", "in_progress"]
const FINISHED_STATUSES = ["resolved", "closed"]

// Which statuses a resident may ask for, given the report's current status
function allowedRequestsFor(currentStatus) {
	if (ACTIVE_STATUSES.includes(currentStatus)) return ["resolved"]
	if (FINISHED_STATUSES.includes(currentStatus)) return ["open", "in_progress"]
	return []
}

// The text shown when a resident asks for something the rules don't allow
function refusalFor(currentStatus) {
	if (ACTIVE_STATUSES.includes(currentStatus)) {
		return "This report can only be asked to move to Resolved"
	}
	return "A resolved or closed report can only be asked to reopen, as Submitted or In progress"
}

// Checks what a resident sent. Returns { requestedStatus, note } or { error }.
function parseStatusRequest(body, currentStatus) {
	const requestedStatus = body && body.requestedStatus
	const note = typeof (body && body.note) === "string" ? body.note.trim() : ""

	if (!allowedRequestsFor(currentStatus).includes(requestedStatus)) {
		return { error: refusalFor(currentStatus) }
	}
	if (note.length < NOTE_MIN || note.length > NOTE_MAX) {
		return { error: `Explain why in ${NOTE_MIN} to ${NOTE_MAX} characters` }
	}
	return { requestedStatus, note }
}

// Checks a staff decision. Declining needs a reason so the resident knows why. Approving may have a note.
function parseDecision(body) {
	const decision = body && body.decision
	const decisionNote = typeof (body && body.decisionNote) === "string" ? body.decisionNote.trim() : ""

	if (decision !== "approve" && decision !== "decline") {
		return { error: "Decision must be approve or decline" }
	}
	if (decisionNote.length > NOTE_MAX) {
		return { error: `The note must be ${NOTE_MAX} characters or fewer` }
	}
	if (decision === "decline" && decisionNote.length < NOTE_MIN) {
		return { error: `Give the reason for declining, in ${NOTE_MIN} to ${NOTE_MAX} characters` }
	}
	return { decision, decisionNote: decisionNote || null }
}

module.exports = { allowedRequestsFor, parseStatusRequest, parseDecision, NOTE_MIN, NOTE_MAX }
