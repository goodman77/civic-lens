import { useEffect, useState } from "react"
import { Link, useLocation, useNavigate, useParams } from "react-router-dom"
import { deleteIssue, getIssue, updateIssue } from "../api/issues"
import { useDashboardContext } from "../components/dashboard/dashboardContext"
import DashboardPageHeader from "../components/dashboard/DashboardPageHeader"
import ReportActivity from "../components/reports/ReportActivity"
import ReportForm from "../components/reports/ReportForm"
import ReportPhoto from "../components/reports/ReportPhoto"
import StaffStatusPanel from "../components/reports/StaffStatusPanel"
import StatusRequestPanel from "../components/reports/StatusRequestPanel"
import VoteButton from "../components/reports/VoteButton"
import Alert from "../components/ui/Alert"
import Badge from "../components/ui/Badge"
import { Button } from "../components/ui/Button"
import Card from "../components/ui/Card"
import Icon from "../components/ui/Icon"
import { usePageTitle } from "../hooks/usePageTitle"
import { ROUTES } from "../routes"
import type { Issue, NewIssue } from "../types/models"
import { formatDate, formatLabel } from "../utils/format"
import { getStatusMeta } from "../utils/status"
import styles from "./ReportDetailsPage.module.css"
import { isStaffRole } from "../utils/roles"

export default function ReportDetailsPage() {
  usePageTitle("Report details")
  const { id = "" } = useParams<{ id: string }>()
  const navigate = useNavigate()
  // Set by the submit page so the user sees a confirmation
  const justCreated = (useLocation().state as { created?: boolean } | null)?.created === true
  const { user, setActiveNav } = useDashboardContext()

  const [issue, setIssue] = useState<Issue | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  // The My reports list opens this page already in edit mode. A choice here overrides that for this report only.
  const wantsEdit = (useLocation().state as { editing?: boolean } | null)?.editing === true
  const [editChoice, setEditChoice] = useState<{ id: string; editing: boolean } | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  useEffect(() => {
    // Ignore responses that arrive after unmount or after the id changes
    let ignore = false

    const loadIssue = async () => {
      setLoading(true)
      setLoadError(null)
      try {
        const data = await getIssue(id)
        if (!ignore) setIssue(data.issue)
      } catch (err) {
        // Backend messages: "Issue not found" (404) or "Invalid ID" (400)
        if (!ignore) {
          setIssue(null)
          setLoadError(err instanceof Error ? err.message : "Could not load this report.")
        }
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    loadIssue()
    return () => {
      ignore = true
    }
  }, [id])

  // Only the person who created a report can change or delete it. The server enforces this too.
  const isOwner = Boolean(user && issue && issue.userId === user.id)
  const ownerKnown = Boolean(user)
  // Someone else's report: the back link goes to the community list, and voting is available
  const viewingOthers = ownerKnown && Boolean(issue) && !isOwner
  // The pencil icon on My reports passes editing: true. Cancel, save, and the Edit button override it.
  const editing = (editChoice?.id === id ? editChoice.editing : wantsEdit) && isOwner

  // Highlight "Community" in the sidebar while viewing someone else's report
  useEffect(() => {
    setActiveNav(viewingOthers ? ROUTES.community : null)
    return () => setActiveNav(null)
  }, [viewingOthers, setActiveNav])

  const handleSave = async (values: NewIssue) => {
    setSaving(true)
    setSaveError(null)
    try {
      const data = await updateIssue(id, values)
      setIssue(data.issue)
      setEditChoice({ id, editing: false })
      setSaved(true)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not save your changes. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteIssue(id)
      navigate(ROUTES.reports, { replace: true, state: { deleted: true } })
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Could not delete this report. Please try again.")
      setDeleting(false)
    }
  }

  const startEditing = () => {
    setSaved(false)
    setSaveError(null)
    setEditChoice({ id, editing: true })
  }

  const stopEditing = () => {
    setSaveError(null)
    setEditChoice({ id, editing: false })
  }

  return (
    <>
      <Link to={viewingOthers ? ROUTES.community : ROUTES.reports} className={styles.back}>
        <Icon name="arrowRight" size={16} className={styles.backIcon} />
        {viewingOthers ? "Back to community reports" : "Back to my reports"}
      </Link>

      {justCreated && (
        <Alert tone="success" className={styles.notice}>
          Your report was submitted.
        </Alert>
      )}

      {saved && (
        <Alert tone="success" className={styles.notice}>
          Your changes were saved.
        </Alert>
      )}

      {loading && (
        <Card as="section">
          <p className="text-muted" role="status">
            Loading report…
          </p>
        </Card>
      )}

      {!loading && loadError && (
        <Alert tone="error" title="We couldn’t open this report">
          {loadError}
        </Alert>
      )}

      {!loading && !loadError && issue && (
        <>
          <DashboardPageHeader eyebrow={issue.categoryLabel || formatLabel(issue.category)} title={issue.title} />

          <Card as="article" className={styles.card}>
            {editing ? (
              <ReportForm
                key={issue.updatedAt}
                initialValues={{
                  title: issue.title,
                  description: issue.description,
                  category: issue.category,
                }}
                submitLabel="Save changes"
                submitting={saving}
                error={saveError}
                existingPhotoOf={issue.hasPhoto ? issue.id : undefined}
                onSubmit={handleSave}
                onCancel={stopEditing}
              />
            ) : (
              <>
                <div className={styles.badges}>
                  <Badge tone={getStatusMeta(issue.status).tone}>{getStatusMeta(issue.status).label}</Badge>
                  {isOwner && <Badge tone="accent">Your report</Badge>}
                </div>

                <dl className={styles.meta}>
                  <dt>Category</dt>
                  <dd>{issue.categoryLabel || formatLabel(issue.category)}</dd>

                  <dt>Submitted by</dt>
                  <dd>{isOwner ? `${issue.authorName} (you)` : issue.authorName}</dd>

                  <dt>Submitted on</dt>
                  <dd>{formatDate(issue.createdAt)}</dd>

                  <dt>Last updated</dt>
                  <dd>{formatDate(issue.updatedAt)}</dd>

                  <dt>Votes</dt>
                  <dd>{issue.votes}</dd>

                  {issue.hasPhoto && (
                    <>
                      <dt>Photo</dt>
                      <dd>
                        <ReportPhoto issueId={issue.id} title={issue.title} />
                      </dd>
                    </>
                  )}
                </dl>

                <h2 className={styles.heading}>Description</h2>
                <p className={styles.description}>{issue.description}</p>

                {ownerKnown && isOwner && (
                  <div className={styles.ownerActions}>
                    {deleteError && (
                      <Alert tone="error" title="We couldn’t delete this report">
                        {deleteError}
                      </Alert>
                    )}

                    {confirmingDelete ? (
                      <div className={styles.confirm} role="group" aria-label="Confirm delete">
                        <p className={styles.confirmText}>Delete this report? This can’t be undone.</p>
                        <div className={styles.buttons}>
                          <Button variant="danger" onClick={handleDelete} disabled={deleting}>
                            {deleting ? "Deleting…" : "Yes, delete report"}
                          </Button>
                          <Button variant="secondary" onClick={() => setConfirmingDelete(false)} disabled={deleting}>
                            Keep report
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className={styles.buttons}>
                        <Button variant="secondary" onClick={startEditing}>
                          <Icon name="pencil" size={18} />
                          Edit report
                        </Button>
                        <Button variant="danger" onClick={() => setConfirmingDelete(true)}>
                          Delete report
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {/* Residents ask staff to move their own report. Staff change the status themselves, just below. */}
                {isOwner && !isStaffRole(user?.role) && <StatusRequestPanel issue={issue} />}

                {isStaffRole(user?.role) && <StaffStatusPanel issue={issue} onChange={setIssue} />}

                {viewingOthers && (
                  <div className={styles.voteArea}>
                    <VoteButton issue={issue} onChange={setIssue} />
                    <p className={styles.note}>Only the person who submitted this report can change or delete it.</p>
                  </div>
                )}
              </>
            )}
          </Card>

          {/* A status change updates updatedAt, so the history reloads after staff change the status */}
          <ReportActivity key={issue.updatedAt} issueId={issue.id} isStaff={isStaffRole(user?.role)} />
        </>
      )}
    </>
  )
}
