import { useEffect } from "react"

const SITE_NAME = "CivicLens"
const DEFAULT_TITLE = `${SITE_NAME} — Report and track local issues`

// Sets document.title so each page has a distinct title for screen readers and browser tabs
export function usePageTitle(title?: string): void {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE_NAME}` : DEFAULT_TITLE
  }, [title])
}
