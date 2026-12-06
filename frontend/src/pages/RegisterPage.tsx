import { useState, type FormEvent } from "react"
import { Link, useNavigate } from "react-router-dom"
import { register } from "../api/auth"
import AuthHeader from "../components/auth/AuthHeader"
import AuthSplitLayout from "../components/auth/AuthSplitLayout"
import styles from "../components/auth/AuthForm.module.css"
import Alert from "../components/ui/Alert"
import { Button } from "../components/ui/Button"
import { FormField, Input } from "../components/ui/FormField"
import { usePageTitle } from "../hooks/usePageTitle"
import { ROUTES } from "../routes"

export default function RegisterPage() {
  usePageTitle("Create account")
  const navigate = useNavigate()
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      // register() saves the token to localStorage
      await register(firstName.trim(), lastName.trim(), email.trim(), password)
      navigate(ROUTES.dashboard)
    } catch (err) {
      // Shows backend validation messages, such as the password rules
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.")
      setSubmitting(false)
    }
  }

  return (
    <AuthSplitLayout>
      <AuthHeader title="Create your account" lede="Join CivicLens to report and track local issues." />

      <form className={styles.form} onSubmit={handleSubmit}>
        {error && <Alert tone="error">{error}</Alert>}

        <div className={styles.row}>
          <FormField label="First name" required>
            {(props) => (
              <Input
                type="text"
                name="first_name"
                autoComplete="given-name"
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                {...props}
              />
            )}
          </FormField>

          <FormField label="Last name" required>
            {(props) => (
              <Input
                type="text"
                name="last_name"
                autoComplete="family-name"
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                {...props}
              />
            )}
          </FormField>
        </div>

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

        <FormField
          label="Password"
          required
          hint="At least 8 characters, with an uppercase letter, a lowercase letter, a number, and a special character."
        >
          {(props) => (
            <Input
              type="password"
              name="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              {...props}
            />
          )}
        </FormField>

        <Button type="submit" fullWidth disabled={submitting} aria-busy={submitting}>
          {submitting ? "Creating account..." : "Create account"}
        </Button>
      </form>

      <p className={styles.switch}>
        Already have an account? <Link to={ROUTES.login}>Log in</Link>
      </p>
    </AuthSplitLayout>
  )
}
