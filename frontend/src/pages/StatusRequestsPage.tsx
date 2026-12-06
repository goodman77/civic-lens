import { useEffect, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { decideStatusRequest, getPendingStatusRequests, type StatusRequest } from "../api/statusRequests"
import { useDashboardContext } from "../components/dashboard/dashboardContext"
import DashboardPageHeader from "../components/dashboard/DashboardPageHeader"
import Alert from "../components/ui/Alert"
import Badge from "../components/ui/Badge"
import { Button } from "../components/ui/Button"
import Card from "../components/ui/Card"
import EmptyState from "../components/ui/EmptyState"
import Icon from "../components/ui/Icon"
import { FormField, Textarea } from "../components/ui/FormField"
import { usePageTitle } from "../hooks/usePageTitle"
import { ROUTES } from "../routes"
import { focusFirstInvalidField } from "../utils/focus"
import { formatDate } from "../utils/format"
import { getStatusMeta, STATUS_META } from "../utils/status"
import styles from "./StatusRequestsPage.module.css"
import { isStaffRole } from "../utils/roles"

const DECLINE_REASON_MIN = 10
const DECLINE_REASON_MAX = 500

type Declining = { id: number; reason: string; error: string | null }

// Staff only. Residents ask for a status change; staff approve it (the report changes) or decline it with a reason.
export default function StatusRequestsPage() {
  usePageTitle("Status requests")
  const { user, userLoading } = useDashboardContext()
  const isStaff = isStaffRole(user?.role)

  const [requests, setRequests] = useState<StatusRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [declining, setDeclining] = useState<Declining | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!isStaff) return
    let ignore = false
    const load = async () => {
      setLoading(true)
      setLoadError(null)
      try {
        const list = await getPendingStatusRequests()
        if (!ignore) setRequests(list)
      } catch (err) {
        if (!ignore) setLoadError(err instanceof Error ? err.message : "Could not load status requests.")
      } finally {
        if (!ignore) setLoading(false)
      }
    }
    load()
    return () => {
      ignore = true
    }
  }, [isStaff, attempt])

  const decide = async (request: StatusRequest, decision: "approve" | "decline", reason?: string) => {
    setBusyId(request.id)
    setActionError(null)
    setMessage(null)
    try {
      const updated = await decideStatusRequest(request.id, decision, reason)
      setRequests((current) => current.filter((item) => item.id !== request.id))
      setDeclining(null)
      const title = request.issue?.title ?? "The report"
      setMessage(
        decision === "approve"
          ? `“${title}” is now ${STATUS_META[updated.requestedStatus].label}.`
          : `Declined the request for “${title}”.`,
      )
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not save your decision. Please try again.")
      // Someone else may have decided it already. Reload the queue so it isn't shown twice.
      setAttempt((current) => current + 1)
    } finally {
      setBusyId(null)
    }
  }

  const handleDecline = (event: FormEvent<HTMLFormElement>, request: StatusRequest) => {
    event.preventDefault()
    if (!declining) return
    const reason = declining.reason.trim()
    if (reason.length < DECLINE_REASON_MIN || reason.length > DECLINE_REASON_MAX) {
      setDeclining({
        ...declining,
        error: `Give the reason in ${DECLINE_REASON_MIN} to ${DECLINE_REASON_MAX} characters.`,
      })
      focusFirstInvalidField(event.currentTarget)
      return
    }
    decide(request, "decline", reason)
  }

  if (!userLoading && user && !isStaff) {
    return (
      <>
        <DashboardPageHeader eyebrow="My workspace / Requests" title="Status requests" />
        <Alert tone="info" title="Only staff can see status requests">
          Residents can ask for a status change from the report’s page. Staff review those requests here.
        </Alert>
      </>
    )
  }

  return (
    <>
      <DashboardPageHeader eyebrow="My workspace / Requests" title="Status requests" />
      <p className={styles.intro}>
        Residents ask you to change a report’s status. Approve a request to make the change, or decline it with a short
        reason the resident will see.
      </p>

      {message && (
        <Alert tone="success" className={styles.notice}>
          {message}
        </Alert>
      )}

      {actionError && (
        <Alert tone="error" title="The decision wasn’t saved" className={styles.notice}>
          {actionError}
        </Alert>
      )}

      {loadError && (
        <Alert tone="error" title="We couldn’t load status requests" className={styles.notice}>
          {loadError}{" "}
          <Button variant="secondary" size="sm" onClick={() => setAttempt((current) => current + 1)}>
            Try again
          </Button>
        </Alert>
      )}

      <Card as="section">
        <h2 className="visually-hidden">Waiting for a decision</h2>

        {loading && (
          <p className="text-muted" role="status">
            Loading status requests…
          </p>
        )}

        {!loading && !loadError && requests.length === 0 && (
          <EmptyState
            icon="checkCircle"
            title="No requests are waiting"
            description="When a resident asks for a status change, it shows up here."
          />
        )}

        {!loading && requests.length > 0 && (
          <>
            <p className={styles.count} role="status">
              {requests.length === 1 ? "1 request waiting" : `${requests.length} requests waiting`}
            </p>
            <ul className={styles.list}>
              {requests.map((request) => {
                const issue = request.issue
                const current = issue ? getStatusMeta(issue.status) : null
                const wanted = getStatusMeta(request.requestedStatus)
                const isDeclining = declining?.id === request.id
                const busy = busyId === request.id

                return (
                  <li key={request.id} className={styles.item}>
                    <div className={styles.header}>
                      <Link to={ROUTES.report(issue?.id ?? request.issueId)} className={styles.title}>
                        {issue?.title ?? "Report"}
                      </Link>
                      <p className={styles.meta}>
                        Asked by {request.requesterName} on {formatDate(request.createdAt)}
                      </p>
                    </div>

                    <p className={styles.change}>
                      {current && <Badge tone={current.tone}>{current.label}</Badge>}
                      <Icon name="arrowRight" size={16} label="changes to" />
                      <Badge tone={wanted.tone}>{wanted.label}</Badge>
                    </p>

                    <blockquote className={styles.note}>{request.note}</blockquote>

                    {isDeclining && declining ? (
                      <form className={styles.decline} onSubmit={(event) => handleDecline(event, request)} noValidate>
                        <FormField
                          label="Reason for declining"
                          required
                          error={declining.error}
                          hint={`${DECLINE_REASON_MIN} to ${DECLINE_REASON_MAX} characters. The resident will see this.`}
                        >
                          {(props) => (
                            <Textarea
                              rows={3}
                              maxLength={DECLINE_REASON_MAX}
                              value={declining.reason}
                              onChange={(event) =>
                                setDeclining({ ...declining, reason: event.target.value, error: null })
                              }
                              {...props}
                            />
                          )}
                        </FormField>
                        <div className={styles.actions}>
                          <Button type="submit" variant="danger" disabled={busy}>
                            {busy ? "Declining…" : "Decline request"}
                          </Button>
                          <Button variant="secondary" onClick={() => setDeclining(null)} disabled={busy}>
                            Cancel
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <div className={styles.actions}>
                        <Button onClick={() => decide(request, "approve")} disabled={busy}>
                          {busy ? "Saving…" : `Approve and mark as ${wanted.label}`}
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => setDeclining({ id: request.id, reason: "", error: null })}
                          disabled={busy}
                        >
                          Decline…
                        </Button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </Card>
    </>
  )
}
