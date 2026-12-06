import { useEffect, useRef, type RefObject } from "react"

// After "Load more", keyboard and screen reader users would otherwise stay on a button that moved or vanished.
// This moves focus to the first report that was just added.
//
//   const markLoadMore = useFocusNewItems(listRef, issues.length, loadingMore)
//   onClick={() => { markLoadMore(issues.length); loadMore() }}
//
// The container must hold a <ul> whose <li> rows each start with a link.
export function useFocusNewItems(containerRef: RefObject<HTMLElement | null>, itemCount: number, loadingMore: boolean) {
  const firstNewIndex = useRef<number | null>(null)

  useEffect(() => {
    if (loadingMore || firstNewIndex.current === null) return
    const index = firstNewIndex.current
    firstNewIndex.current = null
    if (itemCount <= index) return // nothing was added (the request failed)
    const rows = containerRef.current?.querySelectorAll<HTMLElement>(":scope > ul > li")
    rows?.[index]?.querySelector<HTMLElement>("a[href]")?.focus()
  }, [itemCount, loadingMore, containerRef])

  return (previousCount: number) => {
    firstNewIndex.current = previousCount
  }
}
