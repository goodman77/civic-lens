import { useEffect, useState } from "react"
import { getIssuePhoto } from "../api/issues"

type PhotoState = { issueId: number; url: string | null; failed: boolean }

// Loads a report's photo with the signed-in token and returns a temporary URL the <img> can show.
// Pass null when there is nothing to load. The URL is released when the photo changes or the page closes.
export function useIssuePhotoUrl(issueId: number | null): { url: string | null; loading: boolean; failed: boolean } {
  const [state, setState] = useState<PhotoState | null>(null)

  useEffect(() => {
    if (issueId === null) return
    let ignore = false
    let objectUrl: string | null = null

    const load = async () => {
      try {
        const blob = await getIssuePhoto(issueId)
        if (ignore) return
        objectUrl = URL.createObjectURL(blob)
        setState({ issueId, url: objectUrl, failed: false })
      } catch {
        if (!ignore) setState({ issueId, url: null, failed: true })
      }
    }

    load()
    return () => {
      ignore = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [issueId])

  // State left over from an earlier report is ignored
  if (issueId === null) return { url: null, loading: false, failed: false }
  if (state?.issueId !== issueId) return { url: null, loading: true, failed: false }
  return { url: state.url, loading: false, failed: state.failed }
}
