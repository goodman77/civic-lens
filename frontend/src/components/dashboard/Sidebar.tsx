import { Link, useLocation } from "react-router-dom"
import { ROUTES } from "../../routes"
import type { User } from "../../types/models"
import Brand from "../layout/Brand"
import Icon, { type IconName } from "../ui/Icon"
import styles from "./Sidebar.module.css"
import { isStaffRole } from "../../utils/roles"

type NavItem = { to: string; label: string; icon: IconName; end?: boolean; staffOnly?: boolean }

// A community map is added later.
const NAV_ITEMS: NavItem[] = [
  { to: ROUTES.dashboard, label: "Overview", icon: "grid", end: true },
  { to: ROUTES.reports, label: "My reports", icon: "list" },
  { to: ROUTES.community, label: "Community", icon: "users" },
  { to: ROUTES.statusRequests, label: "Requests", icon: "alertCircle", staffOnly: true },
  { to: ROUTES.staffUsers, label: "Users", icon: "shield", staffOnly: true },
  { to: ROUTES.settings, label: "Settings", icon: "settings" },
]

type SidebarProps = {
  user: User | null
  /** When set, this item is the current one regardless of the URL */
  activeNav: string | null
  /** Staff only: how many requests are waiting for a decision (shown as a badge on Requests) */
  pendingRequests?: number
  onNavigate: () => void
  onLogout: () => void
}

const initialsOf = (user: User | null): string =>
  user ? `${user.first_name.charAt(0)}${user.last_name.charAt(0)}`.toUpperCase() : ""

export default function Sidebar({ user, activeNav, pendingRequests = 0, onNavigate, onLogout }: SidebarProps) {
  const { pathname } = useLocation()

  const isCurrent = (item: NavItem): boolean => {
    if (activeNav) return item.to === activeNav
    if (item.end) return pathname === item.to
    return pathname === item.to || pathname.startsWith(`${item.to}/`)
  }

  return (
    <div className={styles.sidebar}>
      <Brand inverted onClick={onNavigate} />

      <nav aria-label="Workspace" className={styles.nav}>
        <p className={styles.sectionLabel} aria-hidden="true">
          Workspace
        </p>
        <ul className={styles.list}>
          {NAV_ITEMS.filter((item) => !item.staffOnly || isStaffRole(user?.role)).map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                onClick={onNavigate}
                className={styles.link}
                aria-current={isCurrent(item) ? "page" : undefined}
              >
                <Icon name={item.icon} size={20} />
                {item.label}
                {item.to === ROUTES.statusRequests && pendingRequests > 0 && (
                  <span className={styles.count} aria-label={`${pendingRequests} waiting for a decision`}>
                    {pendingRequests}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className={styles.account}>
        <div className={styles.profile}>
          <span className={styles.avatar} aria-hidden="true">
            {initialsOf(user) || "?"}
          </span>
          <div className={styles.identity}>
            <p className={styles.name}>{user ? `${user.first_name} ${user.last_name}` : "Your account"}</p>
            {user && <p className={styles.email}>{user.email}</p>}
            {user && isStaffRole(user.role) && <p className={styles.role}>{user.role === "admin" ? "Admin account" : "Staff account"}</p>}
          </div>
        </div>
        <button type="button" className={styles.logout} onClick={onLogout}>
          <Icon name="logOut" size={20} />
          Log out
        </button>
      </div>
    </div>
  )
}
