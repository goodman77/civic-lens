const router = require("express").Router()
const { getAllIssues, getIssueById, getIssuePhoto, createIssue, updateIssue, deleteIssue, voteIssue, unvoteIssue, changeStatus } = require("../controllers/issue.controller")
const { validateIssue, validateId, validateListQuery, validateStatusChange, validateComment } = require("../middleware/issueValidator")
const { requireStaff } = require("../middleware/requireStaff")
const { createStatusRequest, listIssueStatusRequests, withdrawStatusRequest } = require("../controllers/statusRequest.controller")
const { getActivity, createComment } = require("../controllers/issueActivity.controller")

router.get("/", validateListQuery, getAllIssues);

router.get("/:id", validateId, getIssueById);

// The report's photo bytes (only for reports that have one). The browser fetches this with the session token.
router.get("/:id/photo", validateId, getIssuePhoto);

// Status history and staff comments, oldest first
router.get("/:id/activity", validateId, getActivity);

// Staff only: add a note to the report
router.post("/:id/comments", validateId, requireStaff, validateComment, createComment);

router.post("/", validateIssue, createIssue);

router.put("/:id", validateId, validateIssue, updateIssue);

router.delete("/:id", validateId, deleteIssue);

// Staff only: move any report to another status (for example in progress, resolved)
router.patch("/:id/status", validateId, requireStaff, validateStatusChange, changeStatus);

// Vote for someone else's issue, or take the vote back
router.post("/:id/vote", validateId, voteIssue);

router.delete("/:id/vote", validateId, unvoteIssue);

// Residents ask staff to change the status of their own report (see helpers/statusRequestRules.js)
router.post("/:id/status-requests", validateId, createStatusRequest);
router.get("/:id/status-requests", validateId, listIssueStatusRequests);
router.delete("/:id/status-requests/:requestId", validateId, withdrawStatusRequest);

module.exports = router
