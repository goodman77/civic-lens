import { useRef, useState, type KeyboardEvent } from "react"
import { NavLink, useLocation } from "react-router-dom"
import { isLoggedIn } from "../../api/token"
import { ROUTES } from "../../routes"
import { ButtonLink } from "../ui/Button"
import Icon from "../ui/Icon"
import Brand from "./Brand"
import Container from "./Container"
import styles from "./SiteHeader.module.css"

const NAV_ID = "site-navigation"

export default function SiteHeader() {
  const [open, setOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  // Subscribing to the location re-renders the header on every route change,
  // so the Log in / Dashboard link always matches the current session
  useLocation()
  const signedIn = isLoggedIn()

  const closeMenu = () => setOpen(false)

  // Escape closes the mobile menu and returns focus to the button that opened it
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape" && open) {
      setOpen(false)
      menuButtonRef.current?.focus()
    }
  }

  return (
    <header className={styles.header} onKeyDown={handleKeyDown}>
      <Container className={styles.inner}>
        <Brand onClick={closeMenu} />

        <button
          ref={menuButtonRef}
          type="button"
          className={styles.menuButton}
          aria-expanded={open}
          aria-controls={NAV_ID}
          onClick={() => setOpen((current) => !current)}
        >
          <Icon name={open ? "close" : "menu"} size={24} />
          <span className="visually-hidden">{open ? "Close menu" : "Open menu"}</span>
        </button>

        <nav id={NAV_ID} aria-label="Main" className={styles.nav} data-open={open}>
          <ul className={styles.links}>
            <li>
              <NavLink to={ROUTES.home} end onClick={closeMenu} className={styles.link}>
                Home
              </NavLink>
            </li>
            <li>
              <NavLink to={ROUTES.about} onClick={closeMenu} className={styles.link}>
                About
              </NavLink>
            </li>
            <li>
              <NavLink to={ROUTES.contact} onClick={closeMenu} className={styles.link}>
                Contact
              </NavLink>
            </li>
            <li>
              {signedIn ? (
                <NavLink to={ROUTES.dashboard} onClick={closeMenu} className={styles.link}>
                  Dashboard
                </NavLink>
              ) : (
                <NavLink to={ROUTES.login} onClick={closeMenu} className={styles.link}>
                  Log in
                </NavLink>
              )}
            </li>
          </ul>

          <ButtonLink to={signedIn ? ROUTES.newReport : ROUTES.login} onClick={closeMenu} className={styles.cta}>
            <Icon name="plus" size={18} />
            Report an issue
          </ButtonLink>
        </nav>
      </Container>
    </header>
  )
}
