import { useState, type FormEvent } from "react"
import { createCategory } from "../../api/categories"
import { useCategories } from "../../hooks/useCategories"
import { focusFirstInvalidField } from "../../utils/focus"
import Alert from "../ui/Alert"
import { Button } from "../ui/Button"
import Card from "../ui/Card"
import { FormField, Input } from "../ui/FormField"
import styles from "./CategoryManager.module.css"

const NAME_MAX = 40

// Shown to staff only. Residents never see this form. "Other" is already in the list they start with.
export default function CategoryManager() {
  const { categories, loading, error, reload } = useCategories()
  const [name, setName] = useState("")
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [added, setAdded] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    setAdded(null)
    const label = name.trim().replace(/\s+/g, " ")
    if (label.length < 2 || label.length > NAME_MAX) {
      setFieldError(`Enter a category name of 2 to ${NAME_MAX} characters.`)
      focusFirstInvalidField(event.currentTarget)
      return
    }
    if (!/^[A-Za-z0-9]+(?:[ ][A-Za-z0-9]+)*$/.test(label)) {
      setFieldError("Use letters, numbers, and spaces only.")
      focusFirstInvalidField(event.currentTarget)
      return
    }
    setFieldError(null)
    setSaving(true)
    try {
      const category = await createCategory(label)
      setAdded(category.label)
      setName("")
      reload()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not add that category. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card as="section">
      <h2 className={styles.heading}>Categories</h2>
      <p className={styles.help}>
        Residents choose one of these when they submit a report. Other is already included. You can add more. A category
        can’t be renamed or removed once reports use it.
      </p>

      {error && (
        <Alert tone="error" title="We couldn’t load the categories">
          {error}{" "}
          <Button variant="secondary" size="sm" onClick={reload}>
            Try again
          </Button>
        </Alert>
      )}

      {loading ? (
        <p className="text-muted" role="status">
          Loading categories…
        </p>
      ) : (
        <ul className={styles.list}>
          {categories.map((category) => (
            <li key={category.slug}>{category.label}</li>
          ))}
        </ul>
      )}

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {formError && (
          <Alert tone="error" title="The category wasn’t added">
            {formError}
          </Alert>
        )}
        {added && (
          <Alert tone="success">
            <strong>{added}</strong> was added. It shows up in the report form and the category filter.
          </Alert>
        )}
        <FormField label="New category" required error={fieldError} hint="Letters, numbers, and spaces. For example, Dog waste.">
          {(props) => (
            <Input
              type="text"
              maxLength={NAME_MAX}
              value={name}
              autoComplete="off"
              onChange={(event) => {
                setName(event.target.value)
                setFieldError(null)
              }}
              {...props}
            />
          )}
        </FormField>
        <div>
          <Button type="submit" disabled={saving}>
            {saving ? "Adding…" : "Add category"}
          </Button>
        </div>
      </form>
    </Card>
  )
}
