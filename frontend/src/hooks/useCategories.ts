import { useCallback, useEffect, useState } from "react"
import { getCategories, type Category } from "../api/categories"

// Loads the category list. reload() is for after staff add one.
export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let ignore = false
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const next = await getCategories()
        if (!ignore) setCategories(next)
      } catch (err) {
        if (!ignore) setError(err instanceof Error ? err.message : "Could not load categories.")
      } finally {
        if (!ignore) setLoading(false)
      }
    }
    load()
    return () => {
      ignore = true
    }
  }, [attempt])

  const reload = useCallback(() => setAttempt((current) => current + 1), [])

  return { categories, loading, error, reload }
}
