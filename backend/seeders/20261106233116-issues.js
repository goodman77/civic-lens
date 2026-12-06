"use strict"

// Demo reports for the four demo accounts (run the demo-users seeder first). Only those accounts are used,
// so real accounts never get fake reports. The set is meant to be browsed: a mix of statuses and categories,
// status history, a few staff notes, a pending request for the Requests page, and votes that match each report's count.
//
// Seeders are not tracked, so running this twice adds the reports twice. To start fresh, reset the database
// (see "Reset the data" in the README).

const DAY = 24 * 60 * 60 * 1000
const HOUR = 60 * 60 * 1000

const RESIDENT_ONE = "resident1@civiclens.test"
const RESIDENT_TWO = "resident2@civiclens.test"
const STAFF = "staff@civiclens.test"
const ADMIN = "admin@civiclens.test"

// ageDays: how long ago it was reported.
// history: status changes by staff, oldest first. "daysAgo" is when each happened. via "request" means staff approved a resident's request.
// notes: staff notes. voters: who voted for it (the report's vote count is the length of this list).
const REPORTS = [
	{
		owner: RESIDENT_ONE,
		title: "Large pothole on Maple Avenue",
		description: "A deep pothole in the right lane just past the bakery. Two cyclists have already swerved into traffic to avoid it.",
		category: "pothole",
		status: "in_progress",
		ageDays: 6,
		history: [{ to: "in_progress", by: STAFF, daysAgo: 4 }],
		notes: [{ by: STAFF, daysAgo: 4, body: "Repair crew scheduled for this week." }],
		voters: [RESIDENT_TWO, STAFF],
	},
	{
		owner: RESIDENT_ONE,
		title: "Streetlight out near the library",
		description: "The light by the library steps has been dark for several evenings. The path is hard to see after 6pm.",
		category: "streetlight",
		status: "open",
		ageDays: 2,
		voters: [RESIDENT_TWO],
	},
	{
		owner: RESIDENT_ONE,
		title: "Graffiti on the underpass wall",
		description: "Large spray-painted tags covering the whole wall of the Station Road underpass.",
		category: "graffiti",
		status: "resolved",
		ageDays: 14,
		history: [
			{ to: "in_progress", by: STAFF, daysAgo: 12 },
			{ to: "resolved", by: STAFF, daysAgo: 10 },
		],
		notes: [{ by: STAFF, daysAgo: 10, body: "Wall repainted and a protective coating applied." }],
		voters: [RESIDENT_TWO, ADMIN],
	},
	{
		owner: RESIDENT_ONE,
		title: "Unsafe crossing at Oak and 5th",
		description: "Cars turning right rarely stop for people on the crosswalk. Children cross here to get to school.",
		category: "unsafe_intersection",
		status: "open",
		ageDays: 4,
		voters: [RESIDENT_TWO, STAFF, ADMIN],
	},
	{
		owner: RESIDENT_ONE,
		title: "Abandoned house on Birch Lane",
		description: "The house at the end of Birch Lane has broken windows and the garden is badly overgrown.",
		category: "abandoned_property",
		status: "closed",
		ageDays: 20,
		history: [{ to: "closed", by: STAFF, daysAgo: 17 }],
		notes: [{ by: STAFF, daysAgo: 17, body: "Closed: the owner has been contacted and a private clean-up is under way." }],
		voters: [],
	},
	{
		owner: RESIDENT_ONE,
		title: "Broken bench at the Elm Street bus stop",
		description: "One of the bench slats has snapped and sticks out. Someone could easily get hurt.",
		category: "other",
		status: "resolved",
		ageDays: 9,
		history: [{ to: "resolved", by: STAFF, daysAgo: 6, via: "request" }],
		request: {
			state: "approved",
			requestedStatus: "resolved",
			note: "The bench was replaced yesterday, so this can be marked as resolved.",
			decidedBy: STAFF,
			daysAgo: 6,
		},
		voters: [RESIDENT_TWO],
	},
	{
		owner: RESIDENT_TWO,
		title: "Flickering streetlight on Cedar Road",
		description: "The lamp outside number 12 flickers on and off all night.",
		category: "streetlight",
		status: "resolved",
		ageDays: 12,
		history: [
			{ to: "in_progress", by: STAFF, daysAgo: 10 },
			{ to: "resolved", by: ADMIN, daysAgo: 8 },
		],
		notes: [{ by: ADMIN, daysAgo: 8, body: "Bulb and driver replaced. Thanks for reporting." }],
		voters: [RESIDENT_ONE],
	},
	{
		owner: RESIDENT_TWO,
		title: "Deep pothole by the school entrance",
		description: "A pothole has opened up right where parents pull in to drop off. It fills with water when it rains.",
		category: "pothole",
		status: "open",
		ageDays: 1,
		voters: [RESIDENT_ONE, STAFF],
	},
	{
		owner: RESIDENT_TWO,
		title: "Cars speed through the stop sign on Elm Street",
		description: "Many drivers roll through the stop sign at Elm and 3rd without stopping. There have been several near misses.",
		category: "unsafe_intersection",
		status: "in_progress",
		ageDays: 8,
		history: [{ to: "in_progress", by: STAFF, daysAgo: 6 }],
		notes: [{ by: STAFF, daysAgo: 5, body: "The traffic team is reviewing signage and will run a speed check." }],
		voters: [RESIDENT_ONE, STAFF],
	},
	{
		owner: RESIDENT_TWO,
		title: "Vacant lot filling up with rubbish",
		description: "The empty lot behind the corner shop is piling up with rubbish and old furniture.",
		category: "abandoned_property",
		status: "open",
		ageDays: 5,
		voters: [RESIDENT_ONE],
	},
	{
		owner: RESIDENT_TWO,
		title: "Fresh graffiti on the community centre",
		description: "The side wall facing the car park was tagged over the weekend.",
		category: "graffiti",
		status: "in_progress",
		ageDays: 3,
		history: [{ to: "in_progress", by: STAFF, daysAgo: 2 }],
		request: {
			state: "pending",
			requestedStatus: "resolved",
			note: "The wall was painted over this morning, so I think this one is done.",
			daysAgo: 0.25,
		},
		voters: [],
	},
	{
		owner: RESIDENT_TWO,
		title: "Fallen branch across the bike path",
		description: "A big branch came down in the storm and is blocking the path by the river.",
		category: "other",
		status: "closed",
		ageDays: 18,
		history: [{ to: "closed", by: STAFF, daysAgo: 16 }],
		notes: [{ by: STAFF, daysAgo: 16, body: "Closed: the parks department cleared the branch before we visited." }],
		voters: [],
	},
]

/** @type {import('sequelize-cli').Migration} */
module.exports = {
	async up(queryInterface) {
		const { sequelize } = queryInterface
		const [people] = await sequelize.query(
			`SELECT id, email FROM users WHERE email IN (:emails);`,
			{ replacements: { emails: [RESIDENT_ONE, RESIDENT_TWO, STAFF, ADMIN] } },
		)
		const idByEmail = Object.fromEntries(people.map((person) => [person.email, person.id]))
		for (const email of [RESIDENT_ONE, RESIDENT_TWO, STAFF, ADMIN]) {
			if (!idByEmail[email]) throw new Error(`The demo account ${email} was not found. Run the demo-users seeder first.`)
		}

		const now = Date.now()
		const at = (daysAgo) => new Date(now - daysAgo * DAY)

		await sequelize.transaction(async (transaction) => {
			for (const report of REPORTS) {
				const createdAt = at(report.ageDays)
				const lastChange = report.history?.length ? at(report.history.at(-1).daysAgo) : createdAt

				const [[issue]] = await sequelize.query(
					`INSERT INTO issues ("userId", title, description, category, status, votes, "createdAt", "updatedAt")
					 VALUES (:userId, :title, :description, :category, :status, :votes, :createdAt, :updatedAt)
					 RETURNING id;`,
					{
						transaction,
						replacements: {
							userId: idByEmail[report.owner],
							title: report.title,
							description: report.description,
							category: report.category,
							status: report.status,
							votes: report.voters.length,
							createdAt,
							updatedAt: lastChange,
						},
					},
				)

				// Status history: each change runs from the previous status to the next one
				let from = "open"
				const events = (report.history ?? []).map((change) => {
					const event = {
						issueId: issue.id,
						fromStatus: from,
						toStatus: change.to,
						changedById: idByEmail[change.by],
						via: change.via ?? "staff",
						createdAt: at(change.daysAgo),
						updatedAt: at(change.daysAgo),
					}
					from = change.to
					return event
				})
				if (events.length) await queryInterface.bulkInsert("status_events", events, { transaction })

				const notes = (report.notes ?? []).map((note) => ({
					issueId: issue.id,
					userId: idByEmail[note.by],
					body: note.body,
					createdAt: at(note.daysAgo),
					updatedAt: at(note.daysAgo),
				}))
				if (notes.length) await queryInterface.bulkInsert("issue_comments", notes, { transaction })

				if (report.request) {
					const { request } = report
					await queryInterface.bulkInsert(
						"status_requests",
						[
							{
								issueId: issue.id,
								userId: idByEmail[report.owner],
								requestedStatus: request.requestedStatus,
								note: request.note,
								state: request.state,
								decidedById: request.decidedBy ? idByEmail[request.decidedBy] : null,
								decidedAt: request.decidedBy ? at(request.daysAgo) : null,
								createdAt: new Date(now - request.daysAgo * DAY - (request.decidedBy ? 5 * HOUR : 0)),
								updatedAt: at(request.daysAgo),
							},
						],
						{ transaction },
					)
				}

				const votes = report.voters.map((email) => ({
					userId: idByEmail[email],
					issueId: issue.id,
					createdAt: new Date(createdAt.getTime() + HOUR),
					updatedAt: new Date(createdAt.getTime() + HOUR),
				}))
				if (votes.length) await queryInterface.bulkInsert("issue_votes", votes, { transaction })
			}
		})
	},

	// Removes the demo reports only. Their history, notes, requests, votes and photos go with them.
	async down(queryInterface) {
		await queryInterface.sequelize.query(
			`DELETE FROM issues WHERE "userId" IN (SELECT id FROM users WHERE email LIKE '%@civiclens.test');`,
		)
	},
}
