import { useState, type FormEvent } from "react"
import { updateProfile } from "../../api/auth"
import type { User } from "../../types/models"
import { focusFirstInvalidField } from "../../utils/focus"
import { isValidName, NAME_MAX, NAME_RULES } from "../../utils/name"
import Alert from "../ui/Alert"
import { Button } from "../ui/Button"
import { FormField, Input } from "../ui/FormField"
import styles from "./ProfileNameEditor.module.css"

type ProfileNameEditorProps = {
  user: User
  /** Called with the saved profile, so the sidebar and pages show the new name */
  onSaved: (user: User) => void
}

type NameErrors = { first?: string; last?: string }

// Lets people change their first and last name. Email and account type are not editable.
export default function ProfileNameEditor({ user, onSaved }: ProfileNameEditorProps) {
  const [editing, setEditing] = useState(false)
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [errors, setErrors] = useState<NameErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  const startEditing = () => {
    setFirstName(user.first_name)
    setLastName(user.last_name)
    setErrors({})
    setFormError(null)
    setSaved(false)
    setEditing(true)
  }

  const cancel = () => {
    setEditing(false)
    setErrors({})
    setFormError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)

    const first = firstName.trim()
    const last = lastName.trim()
    const nextErrors: NameErrors = {}
    if (!first) nextErrors.first = "Enter your first name."
    else if (!isValidName(first)) nextErrors.first = NAME_RULES
    if (!last) nextErrors.last = "Enter your last name."
    else if (!isValidName(last)) nextErrors.last = NAME_RULES
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      focusFirstInvalidField(event.currentTarget)
      return
    }

    setSaving(true)
    try {
      const data = await updateProfile(first, last)
      onSaved(data.user)
      setEditing(false)
      setSaved(true)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save your name. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  if (!editing) {
    return (
      <div className={styles.wrap}>
        {saved && (
          <Alert tone="success" title="Name updated">
            Your new name now shows on your reports and in the menu.
          </Alert>
        )}
        <div>
          <Button variant="secondary" onClick={startEditing}>
            Change name
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate aria-label="Change your name">
      {formError && (
        <Alert tone="error" title="Your name wasn’t changed">
          {formError}
        </Alert>
      )}

      <div className={styles.row}>
        <FormField label="First name" required error={errors.first}>
          {(props) => (
            <Input
              type="text"
              autoComplete="given-name"
              maxLength={NAME_MAX}
              value={firstName}
              onChange={(event) => {
                setFirstName(event.target.value)
                setErrors((current) => ({ ...current, first: undefined }))
              }}
              {...props}
            />
          )}
        </FormField>

        <FormField label="Last name" required error={errors.last}>
          {(props) => (
            <Input
              type="text"
              autoComplete="family-name"
              maxLength={NAME_MAX}
              value={lastName}
              onChange={(event) => {
                setLastName(event.target.value)
                setErrors((current) => ({ ...current, last: undefined }))
              }}
              {...props}
            />
          )}
        </FormField>
      </div>

      <div className={styles.buttons}>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save name"}
        </Button>
        <Button variant="secondary" onClick={cancel} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
