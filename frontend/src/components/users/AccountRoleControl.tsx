import { useId, useState } from "react"
import { changeAccountRole, type GrantableRole } from "../../api/admin"
import type { StaffUser } from "../../types/models"
import { Button } from "../ui/Button"
import { Select } from "../ui/FormField"
import styles from "./AccountRoleControl.module.css"

type AccountRoleControlProps = {
  person: StaffUser
  onChanged: (user: StaffUser) => void
}

// Admin only. Moves one account between resident and staff, with a Save button so a role is never changed by accident.
// The page does not show this for admins or for the signed-in admin's own row. The server refuses those too.
export default function AccountRoleControl({ person, onChanged }: AccountRoleControlProps) {
  const messageId = useId()
  const current = person.role as GrantableRole
  const [choice, setChoice] = useState<GrantableRole>(current)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)

  const changed = choice !== current

  const save = async () => {
    setSaving(true)
    setError(null)
    setSaved(null)
    try {
      const data = await changeAccountRole(person.id, choice)
      setSaved(`Now ${data.user.role}`)
      onChanged(data.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change the role. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.controls}>
        <Select
          className={styles.select}
          aria-label={`Role of ${person.first_name} ${person.last_name}`}
          aria-describedby={error ? messageId : undefined}
          value={choice}
          disabled={saving}
          onChange={(event) => {
            setChoice(event.target.value as GrantableRole)
            setSaved(null)
            setError(null)
          }}
        >
          <option value="resident">Resident</option>
          <option value="staff">Staff</option>
        </Select>
        {changed && (
          <Button type="button" size="sm" onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        )}
      </div>
      {error && (
        <p id={messageId} className={styles.error} role="alert">
          {error}
        </p>
      )}
      <span className="visually-hidden" role="status">
        {saved ?? ""}
      </span>
    </div>
  )
}
