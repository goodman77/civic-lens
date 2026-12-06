import { useEffect } from "react"
import { Outlet, useLocation } from "react-router-dom"
import SiteFooter from "./SiteFooter"
import SiteHeader from "./SiteHeader"
import SkipLink from "./SkipLink"
import styles from "./PublicLayout.module.css"

// Shell for public pages: skip link, header, page content, footer.
// Child routes render inside <Outlet />. Each page supplies its own <h1>.
export default function PublicLayout() {
  const { pathname } = useLocation()

  // Start every page at the top, like a normal page load
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className={styles.layout}>
      <SkipLink />
      <SiteHeader />
      <main id="main-content" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  )
}
