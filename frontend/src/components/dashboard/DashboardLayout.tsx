import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { Outlet, useLocation, useNavigate } from "react-router-dom"
import { logout } from "../../api/auth"
import { getStaffSummary } from "../../api/staff"
import { useCurrentUser } from "../../hooks/useCurrentUser"
import { ROUTES } from "../../routes"
import Brand from "../layout/Brand"
import SkipLink from "../layout/SkipLink"
import Icon from "../ui/Icon"
import type { DashboardContext } from "./dashboardContext"
import Sidebar from "./Sidebar"
import styles from "./DashboardLayout.module.css"
import { isStaffRole } from "../../utils/roles"

const SIDEBAR_ID = "dashboard-sidebar"

// Shell for the signed-in area: sidebar with profile and log out, plus the page content.
// On desktop the sidebar is always visible. On tablet and phone it becomes a drawer opened from the top bar.
export default function DashboardLayout() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { user, loading: userLoading, setUser } = useCurrentUser()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [activeNav, setActiveNav] = useState<string | null>(null)
  const [pendingRequests, setPendingRequests] = useState(0)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const isStaff = isStaffRole(user?.role)

  // Start every page at the top, like a normal page load
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  // Staff see how many requests are waiting on the Requests item. It is refreshed on every page change,
  // so it is up to date after a decision is made and the user moves on.
  useEffect(() => {
    if (!isStaff) return
    let ignore = false
    const loadCount = async () => {
      try {
        const summary = await getStaffSummary()
        if (!ignore) setPendingRequests(summary.pendingRequests)
      } catch {
        // The badge is a convenience. If it fails, the previous number stays and the page shows its own errors.
      }
    }
    loadCount()
    return () => {
      ignore = true
    }
  }, [isStaff, pathname])

  const closeDrawer = () => setDrawerOpen(false)

  // Escape closes the drawer and returns focus to the button that opened it
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape" && drawerOpen) {
      setDrawerOpen(false)
      menuButtonRef.current?.focus()
    }
  }

  const handleLogout = () => {
    logout()
    navigate(ROUTES.login, { replace: true })
  }

  const context: DashboardContext = { user, userLoading, setUser, setActiveNav }

  return (
    <div className={styles.shell} onKeyDown={handleKeyDown}>
      <SkipLink />

      <header className={styles.topbar}>
        <Brand onClick={closeDrawer} />
        <button
          ref={menuButtonRef}
          type="button"
          className={styles.menuButton}
          aria-expanded={drawerOpen}
          aria-controls={SIDEBAR_ID}
          onClick={() => setDrawerOpen((current) => !current)}
        >
          <Icon name={drawerOpen ? "close" : "menu"} size={24} />
          <span className="visually-hidden">{drawerOpen ? "Close menu" : "Open menu"}</span>
        </button>
      </header>

      <div id={SIDEBAR_ID} className={styles.sidebarSlot} data-open={drawerOpen}>
        <Sidebar
          user={user}
          activeNav={activeNav}
          pendingRequests={isStaff ? pendingRequests : 0}
          onNavigate={closeDrawer}
          onLogout={handleLogout}
        />
      </div>

      {/* Clicking outside the drawer closes it. Keyboard users have the menu button and Escape. */}
      <div className={styles.backdrop} data-open={drawerOpen} onClick={closeDrawer} aria-hidden="true" />

      <main id="main-content" tabIndex={-1} className={styles.main}>
        <Outlet context={context} />
      </main>
    </div>
  )
}
