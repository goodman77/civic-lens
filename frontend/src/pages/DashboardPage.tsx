import { Link } from "react-router-dom"
import { useDashboardContext } from "../components/dashboard/dashboardContext"
import DashboardPageHeader from "../components/dashboard/DashboardPageHeader"
import StaffOverview from "../components/dashboard/StaffOverview"
import StatCard from "../components/dashboard/StatCard"
import StatusBreakdown from "../components/dashboard/StatusBreakdown"
import Alert from "../components/ui/Alert"
import { Button, ButtonLink } from "../components/ui/Button"
import CommunityReportList from "../components/reports/CommunityReportList"
import Card from "../components/ui/Card"
import EmptyState from "../components/ui/EmptyState"
import Icon from "../components/ui/Icon"
import { useIssueList } from "../hooks/useIssueList"
import { usePageTitle } from "../hooks/usePageTitle"
import { ROUTES } from "../routes"
import styles from "./DashboardPage.module.css"
import { isStaffRole } from "../utils/roles"

const RECENT_COUNT = 5

export default function DashboardPage() {
  usePageTitle("Dashboard")
  const { user, userLoading } = useDashboardContext()
  // The totals and status breakdown are about this user's own reports. Only the counts are used here.
  const { counts, loading: countsLoading, error, reload } = useIssueList({
    mine: true,
    pageSize: 1,
    status: "all",
    search: "",
    sort: "newest",
  })
  // The Recent reports card shows the latest reports from everyone. Your own are included and marked "Your report".
  const recent = useIssueList({
    pageSize: RECENT_COUNT,
    status: "all",
    search: "",
    sort: "newest",
  })

  const loading = userLoading || countsLoading
  const profileMissing = !userLoading && !user
  const ready = !loading && !error && !profileMissing
  const stat = (value: number): number | null => (ready ? value : null)
  const recentReady = Boolean(user) && recent.loaded && !recent.error

  return (
    <>
      <DashboardPageHeader
        eyebrow="My workspace / Overview"
        title={user ? `Welcome back, ${user.first_name}!` : "Welcome back!"}
        actions={
          <ButtonLink to={ROUTES.newReport}>
            <Icon name="plus" size={18} />
            New report
          </ButtonLink>
        }
      />

      {error && (
        <Alert tone="error" title="We couldn’t load your reports" className={styles.notice}>
          {error}{" "}
          <Button variant="secondary" size="sm" onClick={reload}>
            Try again
          </Button>
        </Alert>
      )}

      {!error && profileMissing && (
        <Alert tone="error" title="We couldn’t load your account details" className={styles.notice}>
          Your reports can’t be shown without them. Please refresh the page to try again.
        </Alert>
      )}

      {isStaffRole(user?.role) && <StaffOverview />}

      <section aria-label="Your report totals">
        <ul className={styles.stats}>
          <li>
            <StatCard icon="fileText" label="Total reports" value={stat(counts.all)} to={ROUTES.reports} />
          </li>
          <li>
            <StatCard
              icon="send"
              label="Submitted"
              value={stat(counts.open)}
              tone="warning"
              to={ROUTES.reportsWithStatus("open")}
            />
          </li>
          <li>
            <StatCard
              icon="clock"
              label="In progress"
              value={stat(counts.in_progress)}
              tone="info"
              to={ROUTES.reportsWithStatus("in_progress")}
            />
          </li>
          <li>
            <StatCard
              icon="checkCircle"
              label="Resolved"
              value={stat(counts.resolved)}
              tone="success"
              to={ROUTES.reportsWithStatus("resolved")}
            />
          </li>
        </ul>
      </section>

      <div className={styles.columns}>
        <Card as="section" className={styles.recent}>
          <div className={styles.cardHeader}>
            <h2 className={styles.cardTitle}>Recent reports</h2>
            <Link to={ROUTES.community}>View all</Link>
          </div>

          {recent.loading && !recent.loaded && (
            <p className="text-muted" role="status">
              Loading reports…
            </p>
          )}

          {recent.error && (
            <Alert tone="error" title="We couldn’t load the reports">
              {recent.error}{" "}
              <Button variant="secondary" size="sm" onClick={recent.reload}>
                Try again
              </Button>
            </Alert>
          )}

          {recentReady && recent.counts.all === 0 && (
            <EmptyState
              icon="fileText"
              title="No reports yet"
              description="Reports from your community will show up here."
              action={
                <ButtonLink to={ROUTES.newReport}>
                  <Icon name="plus" size={18} />
                  Report an issue
                </ButtonLink>
              }
            />
          )}

          {recentReady && recent.counts.all > 0 && user && (
            <CommunityReportList
              issues={recent.issues}
              currentUserId={user.id}
              onIssueChange={recent.replaceIssue}
              canChangeStatus={isStaffRole(user.role)}
            />
          )}
        </Card>

        <div className={styles.side}>
          <Card as="section">
            <h2 className={styles.cardTitle}>Report status</h2>
            {ready ? (
              <StatusBreakdown counts={counts} total={counts.all} />
            ) : (
              !error && !profileMissing && <p className="text-muted">Loading…</p>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}
