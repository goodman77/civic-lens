import { useState, type FormEvent } from "react"
import { changePassword } from "../api/auth"
import { useDashboardContext } from "../components/dashboard/dashboardContext"
import ProfileNameEditor from "../components/account/ProfileNameEditor"
import DashboardPageHeader from "../components/dashboard/DashboardPageHeader"
import CategoryManager from "../components/reports/CategoryManager"
import Alert from "../components/ui/Alert"
import { Button } from "../components/ui/Button"
import Card from "../components/ui/Card"
import { FormField, Input } from "../components/ui/FormField"
import { usePageTitle } from "../hooks/usePageTitle"
import { focusFirstInvalidField } from "../utils/focus"
import { formatDay } from "../utils/format"
import { isValidPassword, PASSWORD_RULES } from "../utils/password"
import styles from "./SettingsPage.module.css"
import { isStaffRole, roleLabel } from "../utils/roles"

type PasswordErrors = { current?: string; next?: string; confirm?: string }

export default function SettingsPage() {
  usePageTitle("Settings")
  const { user, userLoading, setUser } = useDashboardContext()

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [errors, setErrors] = useState<PasswordErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [succeeded, setSucceeded] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    setSucceeded(false)

    const nextErrors: PasswordErrors = {}
    if (!currentPassword) nextErrors.current = "Enter your current password."
    if (!isValidPassword(newPassword)) nextErrors.next = PASSWORD_RULES
    if (confirmPassword !== newPassword) nextErrors.confirm = "The new passwords don’t match."
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      focusFirstInvalidField(event.currentTarget)
      return
    }

    setSaving(true)
    try {
      await changePassword(currentPassword, newPassword)
      setSucceeded(true)
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
    } catch (err) {
      // The server says "Incorrect current password" (403) or explains a rule it rejected
      setFormError(err instanceof Error ? err.message : "Could not change your password. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <DashboardPageHeader eyebrow="My workspace / Settings" title="Settings" />

      <div className={styles.sections}>
        <Card as="section">
          <h2 className={styles.heading}>Profile</h2>

          {user ? (
            <dl className={styles.details}>
              <dt>Name</dt>
              <dd>
                {user.first_name} {user.last_name}
              </dd>

              <dt>Email</dt>
              <dd>{user.email}</dd>

              <dt>Account type</dt>
              <dd>{roleLabel(user.role)}</dd>

              <dt>Member since</dt>
              <dd>{formatDay(user.createdAt)}</dd>
            </dl>
          ) : (
            <p className="text-muted" role="status">
              {userLoading ? "Loading your profile…" : "We couldn’t load your profile. Refresh the page to try again."}
            </p>
          )}

          {user && <ProfileNameEditor user={user} onSaved={setUser} />}

          <p className={styles.note}>You can change your name. Your email and account type can’t be changed.</p>
        </Card>

        {isStaffRole(user?.role) && <CategoryManager />}

        <Card as="section">
          <h2 className={styles.heading}>Change password</h2>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            {formError && (
              <Alert tone="error" title="Your password wasn’t changed">
                {formError}
              </Alert>
            )}

            {succeeded && (
              <Alert tone="success" title="Password updated">
                Use your new password the next time you sign in.
              </Alert>
            )}

            <FormField label="Current password" required error={errors.current}>
              {(props) => (
                <Input
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  {...props}
                />
              )}
            </FormField>

            <FormField label="New password" required error={errors.next} hint={PASSWORD_RULES}>
              {(props) => (
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  {...props}
                />
              )}
            </FormField>

            <FormField label="Confirm new password" required error={errors.confirm}>
              {(props) => (
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  {...props}
                />
              )}
            </FormField>

            <div>
              <Button type="submit" disabled={saving}>
                {saving ? "Updating…" : "Update password"}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </>
  )
}
