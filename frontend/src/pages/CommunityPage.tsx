import { useId, useRef } from "react"
import { useDashboardContext } from "../components/dashboard/dashboardContext"
import DashboardPageHeader from "../components/dashboard/DashboardPageHeader"
import CategoryFilter from "../components/reports/CategoryFilter"
import CommunityReportList from "../components/reports/CommunityReportList"
import LoadMore from "../components/reports/LoadMore"
import SearchBox from "../components/reports/SearchBox"
import StatusFilter from "../components/reports/StatusFilter"
import Alert from "../components/ui/Alert"
import { Button } from "../components/ui/Button"
import Card from "../components/ui/Card"
import EmptyState from "../components/ui/EmptyState"
import { Select } from "../components/ui/FormField"
import { useFocusNewItems } from "../hooks/useFocusNewItems"
import { useIssueList, type SortOrder } from "../hooks/useIssueList"
import { useListFilters } from "../hooks/useListFilters"
import { usePageTitle } from "../hooks/usePageTitle"
import styles from "./CommunityPage.module.css"
import { isStaffRole } from "../utils/roles"

const PAGE_SIZE = 10

export default function CommunityPage() {
  usePageTitle("Community reports")
  const sortId = useId()
  const { user, userLoading } = useDashboardContext()
  const filters = useListFilters()
  const list = useIssueList({
    pageSize: PAGE_SIZE,
    status: filters.status,
    category: filters.category,
    search: filters.search,
    sort: filters.sort,
  })
  const listRef = useRef<HTMLDivElement>(null)
  const markLoadMore = useFocusNewItems(listRef, list.issues.length, list.loadingMore)

  const loading = userLoading || (list.loading && !list.loaded)
  const profileMissing = !userLoading && !user
  const ready = !loading && !list.error && !profileMissing && user !== null

  // No reports from anyone, with no search and no category chosen, means a brand-new community
  const communityEmpty = ready && list.counts.all === 0 && !filters.search && filters.category === "all"
  const noMatches = ready && !communityEmpty && list.total === 0

  return (
    <>
      <DashboardPageHeader eyebrow="My workspace / Community" title="Community reports" />
      <p className={styles.intro}>
        Reports from people in your community. Vote on the ones that matter to you. You can’t vote on your own reports.
      </p>

      {list.error && (
        <Alert tone="error" title="We couldn’t load the reports" className={styles.notice}>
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

      {ready && !communityEmpty && (
        <>
          <div className={styles.controls}>
            <SearchBox
              value={filters.search}
              onChange={filters.setSearch}
              label="Search community reports"
              placeholder="Search by title or description"
            />
            <CategoryFilter value={filters.category} onChange={filters.setCategory} />
            <div className={styles.sort}>
              <label htmlFor={sortId}>Sort by</label>
              <Select id={sortId} value={filters.sort} onChange={(event) => filters.setSort(event.target.value as SortOrder)}>
                <option value="newest">Newest</option>
                <option value="votes">Most votes</option>
              </Select>
            </div>
          </div>
          <StatusFilter value={filters.status} counts={list.counts} onChange={filters.setStatus} />
        </>
      )}

      <Card as="section">
        <h2 className="visually-hidden">Community reports</h2>

        {loading && (
          <p className="text-muted" role="status">
            Loading reports…
          </p>
        )}

        {communityEmpty && (
          <EmptyState icon="users" title="No reports yet" description="Reports from your community will show up here." />
        )}

        {ready && !communityEmpty && (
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
                    : "Choose another category or status to see more reports."
                }
                action={
                  <Button variant="secondary" onClick={filters.clearAll}>
                    {filters.search ? "Clear search and filters" : "Show all reports"}
                  </Button>
                }
              />
            ) : (
              <>
                <CommunityReportList
                  issues={list.issues}
                  currentUserId={user.id}
                  onIssueChange={list.replaceIssue}
                  canChangeStatus={isStaffRole(user.role)}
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
