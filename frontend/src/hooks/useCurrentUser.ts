import { useEffect, useState } from "react"
import { getMe } from "../api/auth"
import type { User } from "../types/models"

type UseCurrentUser = {
  user: User | null
  loading: boolean
  error: string | null
  /** Replace the loaded profile, for example after the user changes their name */
  setUser: (user: User) => void
}

// Loads the signed-in user's profile from GET /auth/me.
// An invalid or expired token is handled in api/client.ts, which signs the user out.
export function useCurrentUser(): UseCurrentUser {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let ignore = false

    const load = async () => {
      try {
        const data = await getMe()
        if (!ignore) setUser(data.user)
      } catch (err) {
        if (!ignore) setError(err instanceof Error ? err.message : "Could not load your account.")
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    load()
    return () => {
      ignore = true
    }
  }, [])

  return { user, loading, error, setUser }
}
