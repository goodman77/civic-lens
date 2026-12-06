import { Link } from "react-router-dom"
import { ROUTES } from "../../routes"
import Brand from "./Brand"
import Container from "./Container"
import styles from "./SiteFooter.module.css"

// Computed once when the app loads, not on every render
const CURRENT_YEAR = new Date().getFullYear()

export default function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <Container className={styles.inner}>
        <div className={styles.about}>
          <Brand className={styles.brand} />
          <p className={styles.copy}>
            © {CURRENT_YEAR} CivicLens. Built for better communities.
          </p>
        </div>

        <nav aria-label="Footer">
          <ul className={styles.links}>
            <li>
              <Link to={ROUTES.home}>Home</Link>
            </li>
            <li>
              <Link to={ROUTES.about}>About</Link>
            </li>
            <li>
              <Link to={ROUTES.contact}>Contact</Link>
            </li>
          </ul>
        </nav>
      </Container>
    </footer>
  )
}
