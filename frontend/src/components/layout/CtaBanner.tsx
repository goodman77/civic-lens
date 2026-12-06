import { useId } from "react"
import { isLoggedIn } from "../../api/token"
import { ROUTES } from "../../routes"
import { ButtonLink } from "../ui/Button"
import Icon from "../ui/Icon"
import Container from "./Container"
import styles from "./CtaBanner.module.css"

// "Get started" call to action at the bottom of public pages.
// Signed-in visitors go straight to a new report; everyone else is invited to create an account.
export default function CtaBanner() {
  const headingId = useId()
  const signedIn = isLoggedIn()

  return (
    <section aria-labelledby={headingId} className={styles.wrapper}>
      <Container>
        <div className={styles.banner}>
          <div>
            <h2 id={headingId} className={styles.title}>
              Be part of the change.
            </h2>
            <p className={styles.text}>Your neighborhood. Your voice.</p>
          </div>
          <ButtonLink
            to={signedIn ? ROUTES.newReport : ROUTES.register}
            variant="secondary"
            className={styles.action}
          >
            {signedIn ? "Report an issue" : "Get started"}
            <Icon name="arrowRight" size={18} />
          </ButtonLink>
        </div>
      </Container>
    </section>
  )
}
