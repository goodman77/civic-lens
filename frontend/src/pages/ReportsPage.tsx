import { useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import { useDashboardContext } from "../components/dashboard/dashboardContext"
import DashboardPageHeader from "../components/dashboard/DashboardPageHeader"
import ReportList from "../components/dashboard/ReportList"
import CategoryFilter from "../components/reports/CategoryFilter"
import LoadMore from "../components/reports/LoadMore"
import SearchBox from "../components/reports/SearchBox"
import StatusFilter from "../components/reports/StatusFilter"
import Alert from "../components/ui/Alert"
import { Button, ButtonLink } from "../components/ui/Button"
import Card from "../components/ui/Card"
import EmptyState from "../components/ui/EmptyState"
import Icon from "../components/ui/Icon"
import { useFocusNewItems } from "../hooks/useFocusNewItems"
import { useIssueList } from "../hooks/useIssueList"
import { useListFilters } from "../hooks/useListFilters"
import { usePageTitle } from "../hooks/usePageTitle"
import { ROUTES } from "../routes"
import styles from "./ReportsPage.module.css"
import { isStaffRole } from "../utils/roles"

const PAGE_SIZE = 10

export default function ReportsPage() {
  usePageTitle("My reports")
  // Set by the report details page after a delete
  const deletedFromDetails = (useLocation().state as { deleted?: boolean } | null)?.deleted === true
  const [deletedHere, setDeletedHere] = useState(false)
  const deleted = deletedFromDetails || deletedHere
  const { user, userLoading } = useDashboardContext()
  const filters = useListFilters()
  const list = useIssueList({
    mine: true,
    pageSize: PAGE_SIZE,
    status: filters.status,
    category: filters.category,
    search: filters.search,
    sort: "newest",
  })
  const listRef = useRef<HTMLDivElement>(null)
  const markLoadMore = useFocusNewItems(listRef, list.issues.length, list.loadingMore)

  const loading = userLoading || (list.loading && !list.loaded)
  const profileMissing = !userLoading && !user
  const ready = !loading && !list.error && !profileMissing

  // The server counts only this user's reports. Nothing at all, with no search and no category, means a first-time user.
  const hasNoReports = ready && list.counts.all === 0 && !filters.search && filters.category === "all"
  const noMatches = ready && !hasNoReports && list.total === 0

  return (
    <>
      <DashboardPageHeader
        eyebrow="My workspace / Reports"
        title="My reports"
        actions={
          <ButtonLink to={ROUTES.newReport}>
            <Icon name="plus" size={18} />
            New report
          </ButtonLink>
        }
      />

      {deleted && (
        <Alert tone="success" className={styles.notice}>
          Your report was deleted.
        </Alert>
      )}

      {list.error && (
        <Alert tone="error" title="We couldn’t load your reports" className={styles.notice}>
          {list.error}{" "}
          <Button variant="secondary" size="sm" onClick={list.reload}>
            Try again
          </Button>
        </Alert>
      )}

      {!list.error && profileMissing && (
        <Alert tone="error" title="We couldn’t load your account details" className={styles.notice}>
          Refresh the page to try again.
        </Alert>
      )}

      {ready && !hasNoReports && (
        <>
          <SearchBox
            value={filters.search}
            onChange={filters.setSearch}
            label="Search your reports"
            placeholder="Search your reports"
          />
          <CategoryFilter value={filters.category} onChange={filters.setCategory} />
          <StatusFilter value={filters.status} counts={list.counts} onChange={filters.setStatus} />
        </>
      )}

      <Card as="section">
        <h2 className="visually-hidden">Your reports</h2>

        {loading && (
          <p className="text-muted" role="status">
            Loading your reports…
          </p>
        )}

        {hasNoReports && (
          <EmptyState
            icon="fileText"
            title="You haven’t reported anything yet"
            description="Spotted a problem in your neighborhood? Let your community know."
            action={
              <ButtonLink to={ROUTES.newReport}>
                <Icon name="plus" size={18} />
                Report an issue
              </ButtonLink>
            }
          />
        )}

        {ready && !hasNoReports && (
          <div ref={listRef} aria-busy={list.loading} className={list.loading ? styles.refreshing : undefined}>
            <p className={styles.count} role="status">
              {list.total === 0
                ? "No reports found"
                : `Showing ${list.issues.length} of ${list.total} ${list.total === 1 ? "report" : "reports"}`}
            </p>

            {noMatches ? (
              <EmptyState
                icon="search"
                title={
                  filters.search
                    ? `No reports match “${filters.search}”`
                    : filters.category !== "all"
                      ? "No reports in this category"
                      : "No reports with this status"
                }
                description={
                  filters.search
                    ? "Check the spelling, try a different word, or clear the search."
                    : "Choose another category or status to see the rest of your reports."
                }
                action={
                  <Button variant="secondary" onClick={filters.clearAll}>
                    {filters.search ? "Clear search and filters" : "Show all reports"}
                  </Button>
                }
              />
            ) : (
              <>
                <ReportList
                  issues={list.issues}
                  manageable
                  canChangeStatus={isStaffRole(user?.role)}
                  onStatusChange={list.replaceIssue}
                  onDeleted={() => {
                    setDeletedHere(true)
                    list.reload()
                  }}
                />
                <LoadMore
                  hasMore={list.hasMore}
                  loading={list.loadingMore}
                  error={list.loadMoreError}
                  onClick={() => {
                    markLoadMore(list.issues.length)
                    list.loadMore()
                  }}
                />
              </>
            )}
          </div>
        )}
      </Card>
    </>
  )
}
