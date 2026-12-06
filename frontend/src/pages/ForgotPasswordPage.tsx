import { Link } from "react-router-dom"
import AuthHeader from "../components/auth/AuthHeader"
import AuthSplitLayout from "../components/auth/AuthSplitLayout"
import styles from "../components/auth/AuthForm.module.css"
import Alert from "../components/ui/Alert"
import { ButtonLink } from "../components/ui/Button"
import Icon from "../components/ui/Icon"
import { usePageTitle } from "../hooks/usePageTitle"
import { ROUTES } from "../routes"

// CivicLens cannot send password reset emails yet: the backend only supports changing a password
// while signed in. This page says so plainly instead of showing a form that does nothing.
export default function ForgotPasswordPage() {
  usePageTitle("Forgot password")

  return (
    <AuthSplitLayout>
      <AuthHeader title="Forgot your password?" />

      <div className={styles.form}>
        <Alert tone="info" title="Password reset by email isn’t available yet">
          We can’t send reset links at the moment. <Link to={ROUTES.contact}>Contact us</Link> and we’ll help you get back into your
          account.
        </Alert>

        <p className={styles.aux}>
          Already signed in? You can change your password in <Link to={ROUTES.settings}>Settings</Link>.
        </p>

        <ButtonLink to={ROUTES.login} variant="secondary" fullWidth>
          <Icon name="arrowRight" size={18} className={styles.back} />
          Back to log in
        </ButtonLink>
      </div>
    </AuthSplitLayout>
  )
}
