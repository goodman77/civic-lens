import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { getIssues } from "../api/issues"
import type { IssueStatus } from "../constants/issueOptions"
import type { Issue, IssueCounts } from "../types/models"

export type SortOrder = "newest" | "votes"

type Options = {
  /** Only the signed-in user's reports */
  mine?: boolean
  pageSize: number
  status: IssueStatus | "all"
  category?: string
  search: string
  sort: SortOrder
}

const NO_COUNTS: IssueCounts = { all: 0, open: 0, in_progress: 0, resolved: 0, closed: 0 }

const messageOf = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)

// Loads reports one page at a time from GET /issues. The server does the filtering, searching, sorting and
// counting. Changing any option starts again from page 1; loadMore() adds the next page to the list.
export function useIssueList({ mine = false, pageSize, status, category = "all", search, sort }: Options) {
  const [issues, setIssues] = useState<Issue[]>([])
  const [counts, setCounts] = useState<IssueCounts>(NO_COUNTS)
  const [total, setTotal] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  /** True once the first response has arrived. Later refreshes keep showing the old list until the new one lands. */
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  const pageRef = useRef(1)
  // Bumped whenever the options change or the page unmounts, so a slow response for old options is thrown away
  const requestRef = useRef(0)
  const loadingMoreRef = useRef(false)

  const query = useMemo(
    () => ({
      limit: pageSize,
      mine,
      status: status === "all" ? undefined : status,
      category: category === "all" ? undefined : category,
      q: search || undefined,
      sort,
    }),
    [pageSize, mine, status, category, search, sort],
  )

  useEffect(() => {
    const requestId = ++requestRef.current
    loadingMoreRef.current = false

    const load = async () => {
      setLoading(true)
      setError(null)
      setLoadMoreError(null)
      setLoadingMore(false)
      try {
        const data = await getIssues({ ...query, page: 1 })
        if (requestRef.current !== requestId) return
        pageRef.current = 1
        setIssues(data.issues)
        setCounts(data.counts)
        setTotal(data.pagination.total)
        setHasMore(data.pagination.hasMore)
        setLoaded(true)
      } catch (err) {
        if (requestRef.current === requestId) setError(messageOf(err, "Could not load reports."))
      } finally {
        if (requestRef.current === requestId) setLoading(false)
      }
    }

    load()
    return () => {
      requestRef.current += 1
    }
  }, [query, attempt])

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current) return
    loadingMoreRef.current = true
    const requestId = requestRef.current
    setLoadingMore(true)
    setLoadMoreError(null)
    try {
      const data = await getIssues({ ...query, page: pageRef.current + 1 })
      if (requestRef.current !== requestId) return
      pageRef.current += 1
      // A report added meanwhile can shift the pages, so never show the same report twice
      setIssues((current) => {
        const seen = new Set(current.map((issue) => issue.id))
        return [...current, ...data.issues.filter((issue) => !seen.has(issue.id))]
      })
      setCounts(data.counts)
      setTotal(data.pagination.total)
      setHasMore(data.pagination.hasMore)
    } catch (err) {
      if (requestRef.current === requestId) setLoadMoreError(messageOf(err, "Could not load more reports."))
    } finally {
      if (requestRef.current === requestId) {
        loadingMoreRef.current = false
        setLoadingMore(false)
      }
    }
  }, [query])

  /**
   * Swap in an updated copy of one report (for example after a vote) without another request.
   * Pass previousStatus when staff changed the status, so the chip counts move with it.
   * The row stays where it is until the list reloads, even if it no longer matches the status filter.
   */
  const replaceIssue = useCallback((updated: Issue, previousStatus?: string) => {
    setIssues((current) => current.map((issue) => (issue.id === updated.id ? updated : issue)))
    if (previousStatus && previousStatus !== updated.status) {
      const from = previousStatus as IssueStatus
      const to = updated.status as IssueStatus
      setCounts((current) => ({
        ...current,
        [from]: Math.max(0, current[from] - 1),
        [to]: current[to] + 1,
      }))
    }
  }, [])

  /** Load the first page again, for a "Try again" button */
  const reload = useCallback(() => setAttempt((current) => current + 1), [])

  return {
    issues,
    counts,
    total,
    hasMore,
    loaded,
    loading,
    loadingMore,
    error,
    loadMoreError,
    loadMore,
    replaceIssue,
    reload,
  }
}
