import { Button } from "../ui/Button"
import styles from "./LoadMore.module.css"

type LoadMoreProps = {
  hasMore: boolean
  loading: boolean
  /** Set when the last "Load more" failed */
  error: string | null
  onClick: () => void
  /** Button text, for example "Load more accounts". Defaults to "Load more reports". */
  label?: string
}

// "Load more" button under a list, with its own error message if the next page fails.
// Not disabled while loading, so keyboard focus stays on it; extra clicks are ignored by the loader.
export default function LoadMore({ hasMore, loading, error, onClick, label = "Load more reports" }: LoadMoreProps) {
  if (!hasMore && !error) return null

  return (
    <div className={styles.wrap}>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      {hasMore && (
        <Button variant="secondary" onClick={onClick} aria-busy={loading}>
          {loading ? "Loading…" : error ? "Try again" : label}
        </Button>
      )}
    </div>
  )
}
