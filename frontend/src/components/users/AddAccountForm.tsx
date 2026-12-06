import { useState, type FormEvent } from "react"
import { createAccount, type GrantableRole } from "../../api/admin"
import type { StaffUser } from "../../types/models"
import { focusFirstInvalidField } from "../../utils/focus"
import { NAME_MAX, NAME_RULES, isValidName } from "../../utils/name"
import { PASSWORD_RULES, generateTemporaryPassword, isValidPassword } from "../../utils/password"
import { roleLabel } from "../../utils/roles"
import Alert from "../ui/Alert"
import { Button } from "../ui/Button"
import Card from "../ui/Card"
import { FormField, Input, Select } from "../ui/FormField"
import styles from "./AddAccountForm.module.css"

type FieldErrors = Partial<Record<"firstName" | "lastName" | "email" | "password", string>>

type AddAccountFormProps = {
  onCreated: (user: StaffUser) => void
}

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/

// Admin only (the Users page decides who sees it, and the server checks the role again).
// The admin types a temporary password and shares it. The person can change it in Settings.
export default function AddAccountForm({ onCreated }: AddAccountFormProps) {
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<GrantableRole>("resident")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [created, setCreated] = useState<{ name: string; email: string; role: GrantableRole } | null>(null)
  const [saving, setSaving] = useState(false)

  const clear = (field: keyof FieldErrors) => setErrors((current) => ({ ...current, [field]: undefined }))

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    setCreated(null)

    const first = firstName.trim()
    const last = lastName.trim()
    const address = email.trim()
    const next: FieldErrors = {}
    if (!first) next.firstName = "Enter a first name."
    else if (!isValidName(first)) next.firstName = NAME_RULES
    if (!last) next.lastName = "Enter a last name."
    else if (!isValidName(last)) next.lastName = NAME_RULES
    if (!address) next.email = "Enter an email address."
    else if (!EMAIL_PATTERN.test(address)) next.email = "Enter a valid email address."
    if (!password) next.password = "Enter a temporary password."
    else if (!isValidPassword(password)) next.password = PASSWORD_RULES
    setErrors(next)
    if (Object.keys(next).length > 0) {
      focusFirstInvalidField(event.currentTarget)
      return
    }

    setSaving(true)
    try {
      const data = await createAccount({ first_name: first, last_name: last, email: address, password, role })
      setCreated({ name: `${data.user.first_name} ${data.user.last_name}`, email: data.user.email, role })
      setFirstName("")
      setLastName("")
      setEmail("")
      setPassword("")
      setRole("resident")
      onCreated(data.user)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not create the account. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card as="section" className={styles.card}>
      <h2 className={styles.heading}>Add an account</h2>
      <p className={styles.help}>
        Create a resident or staff account. Choose a temporary password and share it with the person. They can change it in
        Settings after they sign in.
      </p>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {formError && (
          <Alert tone="error" title="The account wasn’t created">
            {formError}
          </Alert>
        )}
        {created && (
          <Alert tone="success">
            <strong>{created.name}</strong> can now sign in as {roleLabel(created.role).toLowerCase()} with{" "}
            <strong>{created.email}</strong> and the temporary password you chose.
          </Alert>
        )}

        <div className={styles.row}>
          <FormField label="First name" required error={errors.firstName}>
            {(props) => (
              <Input
                type="text"
                maxLength={NAME_MAX}
                autoComplete="off"
                value={firstName}
                onChange={(event) => {
                  setFirstName(event.target.value)
                  clear("firstName")
                }}
                {...props}
              />
            )}
          </FormField>
          <FormField label="Last name" required error={errors.lastName}>
            {(props) => (
              <Input
                type="text"
                maxLength={NAME_MAX}
                autoComplete="off"
                value={lastName}
                onChange={(event) => {
                  setLastName(event.target.value)
                  clear("lastName")
                }}
                {...props}
              />
            )}
          </FormField>
        </div>

        <div className={styles.row}>
          <FormField label="Email" required error={errors.email}>
            {(props) => (
              <Input
                type="email"
                autoComplete="off"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  clear("email")
                }}
                {...props}
              />
            )}
          </FormField>
          <FormField label="Role" required>
            {(props) => (
              <Select value={role} onChange={(event) => setRole(event.target.value as GrantableRole)} {...props}>
                <option value="resident">Resident</option>
                <option value="staff">Staff</option>
              </Select>
            )}
          </FormField>
        </div>

        <FormField label="Temporary password" required error={errors.password} hint={PASSWORD_RULES}>
          {(props) => (
            <div className={styles.passwordRow}>
              {/* Shown as text on purpose: the admin has to read it out or send it to the person */}
              <Input
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  clear("password")
                }}
                {...props}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setPassword(generateTemporaryPassword())
                  clear("password")
                }}
              >
                Generate
              </Button>
            </div>
          )}
        </FormField>

        <div>
          <Button type="submit" disabled={saving}>
            {saving ? "Creating…" : "Create account"}
          </Button>
        </div>
      </form>
    </Card>
  )
}
