import { isLoggedIn } from "../api/token"
import PageHeader from "../components/layout/PageHeader"
import Section from "../components/layout/Section"
import { ButtonLink } from "../components/ui/Button"
import { usePageTitle } from "../hooks/usePageTitle"
import { ROUTES } from "../routes"
import styles from "./NotFoundPage.module.css"

// Shown for any address that doesn't match a page, instead of silently sending people to the login page
export default function NotFoundPage() {
  usePageTitle("Page not found")
  const signedIn = isLoggedIn()

  return (
    <>
      <PageHeader
        tag="Error 404"
        title={
          <>
            We can’t find that <span className="accent-text">page</span>
          </>
        }
        lede="The address may be mistyped, or the page may have moved."
      />
      <Section>
        <div className={styles.actions}>
          <ButtonLink to={ROUTES.home}>Go to the homepage</ButtonLink>
          {signedIn ? (
            <ButtonLink to={ROUTES.dashboard} variant="secondary">
              Open your dashboard
            </ButtonLink>
          ) : (
            <ButtonLink to={ROUTES.login} variant="secondary">
              Log in
            </ButtonLink>
          )}
        </div>
      </Section>
    </>
  )
}
