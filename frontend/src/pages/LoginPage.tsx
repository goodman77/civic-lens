import { useState, type FormEvent } from "react"
import { Link, useNavigate } from "react-router-dom"
import { login } from "../api/auth"
import AuthHeader from "../components/auth/AuthHeader"
import AuthSplitLayout from "../components/auth/AuthSplitLayout"
import styles from "../components/auth/AuthForm.module.css"
import Alert from "../components/ui/Alert"
import { Button } from "../components/ui/Button"
import { FormField, Input } from "../components/ui/FormField"
import { usePageTitle } from "../hooks/usePageTitle"
import { ROUTES } from "../routes"

export default function LoginPage() {
  usePageTitle("Log in")
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      // login() saves the token to localStorage
      await login(email.trim(), password)
      navigate(ROUTES.dashboard)
    } catch (err) {
      // client.ts throws an Error carrying the backend's message
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.")
      setSubmitting(false)
    }
  }

  return (
    <AuthSplitLayout>
      <AuthHeader title="Welcome back" lede="Sign in to CivicLens." />

      <form className={styles.form} onSubmit={handleSubmit}>
        {error && <Alert tone="error">{error}</Alert>}

        <FormField label="Email address" required>
          {(props) => (
            <Input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              {...props}
            />
          )}
        </FormField>

        <FormField label="Password" required>
          {(props) => (
            <Input
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              {...props}
            />
          )}
        </FormField>

        <p className={styles.aux}>
          <Link to={ROUTES.forgotPassword}>Forgot your password?</Link>
        </p>

        <Button type="submit" fullWidth disabled={submitting} aria-busy={submitting}>
          {submitting ? "Signing in..." : "Sign in"}
        </Button>
      </form>

      <p className={styles.switch}>
        No account yet? <Link to={ROUTES.register}>Create an account</Link>
      </p>
    </AuthSplitLayout>
  )
}
