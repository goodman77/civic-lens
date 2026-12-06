import { useOutletContext } from "react-router-dom"
import type { User } from "../../types/models"

// What DashboardLayout shares with the pages rendered inside it
export type DashboardContext = {
  /** null while loading, or if the profile could not be loaded */
  user: User | null
  userLoading: boolean
  /** Use after the profile changes, so the sidebar and every page show the new details */
  setUser: (user: User) => void
  /** A page can say which sidebar item it belongs to when the URL alone does not tell (null = decide from the URL) */
  setActiveNav: (to: string | null) => void
}

export const useDashboardContext = () => useOutletContext<DashboardContext>()
