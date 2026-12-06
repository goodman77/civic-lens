import { useSearchParams } from "react-router-dom"
import type { StatusFilterValue } from "../components/reports/StatusFilter"
import { ISSUE_STATUSES, type IssueStatus } from "../constants/issueOptions"
import type { SortOrder } from "./useIssueList"

// Same shape the backend accepts for a category slug, including ones staff add later
const CATEGORY_SLUG = /^[a-z0-9_]{1,40}$/

// Same limit the backend enforces for searches
export const SEARCH_MAX_LENGTH = 100

// The status, category, search text and sort order live in the URL
// (for example /community?status=resolved&category=streetlight&q=light&sort=votes),
// so links can open a list already filtered and the browser's back button works.
// Anything in the URL that isn't valid falls back to the default.
export function useListFilters() {
  const [searchParams, setSearchParams] = useSearchParams()

  const statusParam = searchParams.get("status") ?? ""
  const status: StatusFilterValue = (ISSUE_STATUSES as readonly string[]).includes(statusParam)
    ? (statusParam as IssueStatus)
    : "all"
  const categoryParam = searchParams.get("category") ?? ""
  const category = CATEGORY_SLUG.test(categoryParam) ? categoryParam : "all"
  const search = (searchParams.get("q") ?? "").trim().slice(0, SEARCH_MAX_LENGTH)
  const sort: SortOrder = searchParams.get("sort") === "votes" ? "votes" : "newest"

  // Writes one setting and leaves the others alone. "replace" keeps the back button for real page changes.
  const write = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  return {
    status,
    category,
    search,
    sort,
    setStatus: (value: StatusFilterValue) => write("status", value === "all" ? null : value),
    setCategory: (value: string) => write("category", value === "all" ? null : value),
    setSearch: (value: string) => write("q", value.trim() || null),
    setSort: (value: SortOrder) => write("sort", value === "newest" ? null : value),
    clearAll: () => setSearchParams({}, { replace: true }),
  }
}
