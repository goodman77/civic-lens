import { useEffect, useRef, useState } from "react"
import { getStaffUsers } from "../api/staff"
import { useDashboardContext } from "../components/dashboard/dashboardContext"
import DashboardPageHeader from "../components/dashboard/DashboardPageHeader"
import LoadMore from "../components/reports/LoadMore"
import AccountRoleControl from "../components/users/AccountRoleControl"
import AddAccountForm from "../components/users/AddAccountForm"
import Alert from "../components/ui/Alert"
import Badge from "../components/ui/Badge"
import { Button } from "../components/ui/Button"
import Card from "../components/ui/Card"
import EmptyState from "../components/ui/EmptyState"
import { usePageTitle } from "../hooks/usePageTitle"
import type { StaffUser, StaffUserCounts } from "../types/models"
import { formatDay } from "../utils/format"
import { isAdminRole, isStaffRole, roleLabel } from "../utils/roles"
import styles from "./StaffUsersPage.module.css"

const ROLE_TONE: Record<StaffUser["role"], "neutral" | "accent" | "info"> = {
  resident: "neutral",
  staff: "accent",
  admin: "info",
}

// Staff and admins. Everyone with an account, with their role and how many reports they have submitted.
// Admins also get an "Add an account" form and can move a resident or staff member to the other role.
// The list loads 20 accounts at a time. "Load more accounts" adds the next 20.
export default function StaffUsersPage() {
  usePageTitle("Users")
  const { user, userLoading } = useDashboardContext()
  const isStaff = isStaffRole(user?.role)
  const isAdmin = isAdminRole(user?.role)

  const [users, setUsers] = useState<StaffUser[]>([])
  const [counts, setCounts] = useState<StaffUserCounts | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  // The last page that was loaded. Used to ignore a "Load more" response that arrives after a reload.
  const pageRef = useRef(1)

  useEffect(() => {
    if (!isStaff) return
    let ignore = false
    const load = async () => {
      setLoading(true)
      setLoadError(null)
      setLoadMoreError(null)
      try {
        const data = await getStaffUsers({ page: 1 })
        if (ignore) return
        pageRef.current = 1
        setUsers(data.users)
        setCounts(data.counts)
        setHasMore(data.pagination.hasMore)
      } catch (err) {
        if (!ignore) setLoadError(err instanceof Error ? err.message : "Could not load users.")
      } finally {
        if (!ignore) setLoading(false)
      }
    }
    load()
    return () => {
      ignore = true
    }
  }, [isStaff, attempt])

  const loadMore = async () => {
    if (loadingMore) return
    const nextPage = pageRef.current + 1
    setLoadingMore(true)
    setLoadMoreError(null)
    try {
      const data = await getStaffUsers({ page: nextPage })
      if (pageRef.current !== nextPage - 1) return
      pageRef.current = nextPage
      // An account that joined while paging can shift the pages, so never show the same person twice
      setUsers((current) => {
        const seen = new Set(current.map((person) => person.id))
        return [...current, ...data.users.filter((person) => !seen.has(person.id))]
      })
      setCounts(data.counts)
      setHasMore(data.pagination.hasMore)
    } catch (err) {
      setLoadMoreError(err instanceof Error ? err.message : "Could not load more accounts.")
    } finally {
      setLoadingMore(false)
    }
  }

  // A new account: show it straight away and keep the totals right, without reloading the whole list
  const handleCreated = (created: StaffUser) => {
    setUsers((current) => (current.some((person) => person.id === created.id) ? current : [created, ...current]))
    setCounts((current) =>
      current ? { ...current, all: current.all + 1, [created.role]: current[created.role] + 1 } : current,
    )
  }

  // A role was changed: update that row and move one from the old role's total to the new one
  const handleRoleChanged = (updated: StaffUser) => {
    const before = users.find((person) => person.id === updated.id)
    setUsers((current) => current.map((person) => (person.id === updated.id ? updated : person)))
    if (before && before.role !== updated.role) {
      setCounts((current) =>
        current ? { ...current, [before.role]: current[before.role] - 1, [updated.role]: current[updated.role] + 1 } : current,
      )
    }
  }

  if (!userLoading && user && !isStaff) {
    return (
      <>
        <DashboardPageHeader eyebrow="My workspace / Users" title="Users" />
        <Alert tone="info" title="Only staff can see users">
          The list of accounts is for staff only.
        </Alert>
      </>
    )
  }

  const residentCount = counts?.resident ?? 0
  const staffCount = counts?.staff ?? 0
  const adminCount = counts?.admin ?? 0
  const total = counts?.all ?? 0

  return (
    <>
      <DashboardPageHeader eyebrow="My workspace / Users" title="Users" />
      <p className={styles.intro}>
        {isAdmin
          ? "Everyone with an account, with their role and how many reports they have submitted. You can add accounts and move people between resident and staff."
          : "Everyone with an account, with their role and how many reports they have submitted. This page only shows information. Use Settings to manage your own account."}
      </p>

      {isAdmin && <AddAccountForm onCreated={handleCreated} />}

      {loadError && (
        <Alert tone="error" title="We couldn’t load the users" className={styles.notice}>
          {loadError}{" "}
          <Button variant="secondary" size="sm" onClick={() => setAttempt((current) => current + 1)}>
            Try again
          </Button>
        </Alert>
      )}

      <Card as="section">
        <h2 className="visually-hidden">All accounts</h2>

        {loading && users.length === 0 && (
          <p className="text-muted" role="status">
            Loading users…
          </p>
        )}

        {!loading && !loadError && users.length === 0 && (
          <EmptyState icon="users" title="No accounts yet" description="Accounts will show up here once people sign up." />
        )}

        {users.length > 0 && counts && (
          <>
            <p className={styles.summary} role="status">
              Showing {users.length} of {total} {total === 1 ? "account" : "accounts"}: {residentCount} resident
              {residentCount === 1 ? "" : "s"}, {staffCount} staff, {adminCount} {adminCount === 1 ? "admin" : "admins"}
            </p>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Email</th>
                    <th scope="col">Role</th>
                    <th scope="col">Reports</th>
                    <th scope="col">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((person) => (
                    <tr key={person.id}>
                      <td>
                        {person.first_name} {person.last_name}
                        {person.id === user?.id && <span className={styles.you}> (you)</span>}
                      </td>
                      <td>{person.email}</td>
                      <td>
                        {isAdmin && person.role !== "admin" && person.id !== user?.id ? (
                          <AccountRoleControl person={person} onChanged={handleRoleChanged} />
                        ) : (
                          <Badge tone={ROLE_TONE[person.role]}>{roleLabel(person.role)}</Badge>
                        )}
                      </td>
                      <td className={styles.count}>{person.reportCount}</td>
                      <td>{formatDay(person.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <LoadMore
              hasMore={hasMore}
              loading={loadingMore}
              error={loadMoreError}
              onClick={loadMore}
              label="Load more accounts"
            />
          </>
        )}
      </Card>
    </>
  )
}
