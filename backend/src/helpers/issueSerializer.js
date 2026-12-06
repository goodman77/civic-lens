const { IssueVote } = require("../models/vote.model")
const { StatusRequest } = require("../models/statusRequest.model")

// "Dana Tester" -> "Dana T."
// Only the first name and the first letter of the last name ever leave the server (never the email).
function formatAuthorName(user) {
	if (!user) return "Unknown"
	const firstName = String(user.first_name || "").trim()
	const lastInitial = String(user.last_name || "").trim().charAt(0).toUpperCase()
	return lastInitial ? `${firstName} ${lastInitial}.` : firstName
}

// Turns an Issue into the JSON the API returns: the issue's own fields plus
//   authorName: who submitted it
//   categoryLabel: the name people see ("Dog waste"), not the stored slug
//   votedByMe:  whether the signed-in user has voted for it
//   hasPhoto:   whether the report has a photo (the bytes are fetched separately, from GET /issues/:id/photo)
// `author` is only needed when the issue was loaded without its user (for example right after create).
// hasPhoto comes from the included issuePhoto row when the query included it, unless the caller says otherwise.
function toIssueJson(issue, { author, votedByMe, categoryLabel, hasPhoto }) {
	const { user, categoryInfo, issuePhoto, ...fields } = issue.get({ plain: true })
	return {
		...fields,
		categoryLabel: categoryLabel || categoryInfo?.label || fields.category,
		authorName: formatAuthorName(author || user),
		votedByMe,
		hasPhoto: hasPhoto ?? Boolean(issuePhoto),
	}
}

// Which of these issues has this user voted for? Returns a Set of issue ids.
async function findVotedIssueIds(userId, issueIds) {
	if (issueIds.length === 0) return new Set()
	const votes = await IssueVote.findAll({
		where: { userId, issueId: issueIds },
		attributes: ["issueId"],
	})
	return new Set(votes.map((vote) => vote.issueId))
}

// Which of these issues has a status request still waiting for staff? Returns a Set of issue ids.
async function findPendingRequestIssueIds(issueIds) {
	if (issueIds.length === 0) return new Set()
	const requests = await StatusRequest.findAll({
		where: { issueId: issueIds, state: "pending" },
		attributes: ["issueId"],
	})
	return new Set(requests.map((request) => request.issueId))
}

module.exports = { formatAuthorName, toIssueJson, findVotedIssueIds, findPendingRequestIssueIds }
