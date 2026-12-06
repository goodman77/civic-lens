import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { getStaffSummary } from "../../api/staff"
import { ROUTES } from "../../routes"
import type { StaffSummary } from "../../types/models"
import { formatDate } from "../../utils/format"
import { getStatusMeta } from "../../utils/status"
import Alert from "../ui/Alert"
import Badge from "../ui/Badge"
import { Button } from "../ui/Button"
import Card from "../ui/Card"
import StatCard from "./StatCard"
import StatusBreakdown from "./StatusBreakdown"
import styles from "./StaffOverview.module.css"

// Staff dashboard: how the whole community's reports are doing, what needs a decision, and the newest reports.
export default function StaffOverview() {
  const [summary, setSummary] = useState<StaffSummary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let ignore = false
    const load = async () => {
      setError(null)
      try {
        const data = await getStaffSummary()
        if (!ignore) setSummary(data)
      } catch (err) {
        if (!ignore) setError(err instanceof Error ? err.message : "Could not load the staff overview.")
      }
    }
    load()
    return () => {
      ignore = true
    }
  }, [reloadKey])

  return (
    <section aria-labelledby="staff-overview-heading" className={styles.section}>
      <div className={styles.header}>
        <h2 id="staff-overview-heading" className={styles.title}>
          Staff overview
        </h2>
        <Link to={ROUTES.statusRequests}>Review requests</Link>
      </div>

      {error && (
        <Alert tone="error" title="We couldn’t load the staff overview">
          {error}{" "}
          <Button variant="secondary" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
            Try again
          </Button>
        </Alert>
      )}

      {!summary && !error && (
        <p className="text-muted" role="status">
          Loading the staff overview…
        </p>
      )}

      {summary && (
        <>
          <ul className={styles.stats}>
            <li>
              <StatCard
                icon="alertCircle"
                label="Waiting for a decision"
                value={summary.pendingRequests}
                tone="warning"
                to={ROUTES.statusRequests}
              />
            </li>
            <li>
              <StatCard icon="fileText" label="Reports this week" value={summary.newThisWeek} tone="info" to={ROUTES.community} />
            </li>
            <li>
              <StatCard icon="grid" label="All reports" value={summary.counts.all} to={ROUTES.community} />
            </li>
          </ul>

          <div className={styles.columns}>
            <Card as="div" className={styles.panel}>
              <h3 className={styles.panelTitle}>By status</h3>
              <StatusBreakdown counts={summary.counts} total={summary.counts.all} />
            </Card>

            <Card as="div" className={styles.panel}>
              <h3 className={styles.panelTitle}>Newest reports</h3>
              {summary.recent.length === 0 ? (
                <p className="text-muted">No reports have been submitted yet.</p>
              ) : (
                <ul className={styles.recent}>
                  {summary.recent.map((report) => (
                    <li key={report.id} className={styles.recentItem}>
                      <Link to={ROUTES.report(report.id)} className={styles.recentLink}>
                        {report.title}
                      </Link>
                      <span className={styles.recentMeta}>
                        {report.authorName} · {formatDate(report.createdAt)}
                      </span>
                      <Badge tone={getStatusMeta(report.status).tone}>{getStatusMeta(report.status).label}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}
    </section>
  )
}
