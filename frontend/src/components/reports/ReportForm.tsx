import { useState, type FormEvent } from "react"
import { DESCRIPTION_MAX_LENGTH, TITLE_MAX_LENGTH } from "../../constants/issueOptions"
import { useCategories } from "../../hooks/useCategories"
import { useIssuePhotoUrl } from "../../hooks/useIssuePhotoUrl"
import type { NewIssue } from "../../types/models"
import { focusFirstInvalidField } from "../../utils/focus"
import { formatLabel } from "../../utils/format"
import { checkPhotoFile, readPhotoAsDataUrl } from "../../utils/photo"
import Alert from "../ui/Alert"
import { Button } from "../ui/Button"
import { FormField, Input, Select, Textarea } from "../ui/FormField"
import PhotoField from "./PhotoField"
import styles from "./ReportForm.module.css"

type FieldErrors = { title?: string; description?: string }

// What happens to the report's photo when the form is saved
//   keep: the photo already on the report stays as it is (edits only)
//   none: no photo (new report, or the photo was removed)
//   new:  the chosen file, as a data URL
type PhotoChoice = { kind: "keep" } | { kind: "none" } | { kind: "new"; dataUrl: string }

type ReportFormProps = {
  initialValues?: NewIssue
  submitLabel: string
  submitting: boolean
  /** Message from the server, shown above the buttons */
  error: string | null
  /** When editing a report that already has a photo, the id of that report (its photo is shown and kept unless changed) */
  existingPhotoOf?: number
  onSubmit: (values: NewIssue) => void
  onCancel?: () => void
}

const EMPTY_VALUES: NewIssue = {
  title: "",
  description: "",
  category: "pothole",
}

// Used for both submitting a new report and editing one. The parent decides what happens with the values.
export default function ReportForm({
  initialValues = EMPTY_VALUES,
  submitLabel,
  submitting,
  error,
  existingPhotoOf,
  onSubmit,
  onCancel,
}: ReportFormProps) {
  const [values, setValues] = useState<NewIssue>(initialValues)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const { categories, loading: categoriesLoading } = useCategories()
  const categoryOptions =
    categories.some((category) => category.slug === values.category) || categories.length === 0
      ? categories
      : [...categories, { slug: values.category, label: formatLabel(values.category) }]

  const existingPhoto = useIssuePhotoUrl(existingPhotoOf ?? null)
  const [photo, setPhoto] = useState<PhotoChoice>(
    existingPhotoOf !== undefined ? { kind: "keep" } : { kind: "none" },
  )
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [readingPhoto, setReadingPhoto] = useState(false)

  // Typing in a field clears its error straight away; the rest are checked on submit
  const update = <K extends keyof NewIssue>(key: K, value: NewIssue[K]) => {
    setValues((current) => ({ ...current, [key]: value }))
    if (key === "title" || key === "description") {
      setFieldErrors((current) => ({ ...current, [key]: undefined }))
    }
  }

  const handleChoosePhoto = async (file: File) => {
    const problem = checkPhotoFile(file)
    setPhotoError(problem)
    if (problem) return
    setReadingPhoto(true)
    try {
      const dataUrl = await readPhotoAsDataUrl(file)
      setPhoto({ kind: "new", dataUrl })
    } catch {
      setPhotoError("We couldn’t read that photo. Try another file.")
    } finally {
      setReadingPhoto(false)
    }
  }

  const previewUrl = photo.kind === "new" ? photo.dataUrl : photo.kind === "keep" ? existingPhoto.url : null
  // If the current photo could not be downloaded, saving still keeps it (the server is not told to remove it)
  const shownPhotoError =
    photoError ?? (photo.kind === "keep" && existingPhoto.failed ? "We couldn’t load the current photo. Saving keeps it." : null)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const title = values.title.trim()
    const description = values.description.trim()

    const nextErrors: FieldErrors = {}
    if (!title) nextErrors.title = "Enter a title for this report."
    if (!description) nextErrors.description = "Describe the problem so others can understand it."
    setFieldErrors(nextErrors)
    if (nextErrors.title || nextErrors.description) {
      focusFirstInvalidField(event.currentTarget)
      return
    }

    // undefined leaves the photo alone (the JSON omits it), null removes it, a data URL replaces it
    const photoValue = photo.kind === "new" ? photo.dataUrl : photo.kind === "none" ? null : undefined
    onSubmit({ ...values, title, description, photo: photoValue })
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      {error && (
        <Alert tone="error" title="We couldn’t save this report">
          {error}
        </Alert>
      )}

      <FormField
        label="Title"
        required
        error={fieldErrors.title}
        hint={`${values.title.length} of ${TITLE_MAX_LENGTH} characters`}
      >
        {(props) => (
          <Input
            type="text"
            maxLength={TITLE_MAX_LENGTH}
            value={values.title}
            onChange={(event) => update("title", event.target.value)}
            {...props}
          />
        )}
      </FormField>

      <FormField
        label="Description"
        required
        error={fieldErrors.description}
        hint={`${values.description.length} of ${DESCRIPTION_MAX_LENGTH} characters`}
      >
        {(props) => (
          <Textarea
            rows={6}
            maxLength={DESCRIPTION_MAX_LENGTH}
            value={values.description}
            onChange={(event) => update("description", event.target.value)}
            {...props}
          />
        )}
      </FormField>

      <FormField label="Category" required className={styles.category}>
        {(props) => (
          <Select
            value={values.category}
            disabled={categoriesLoading && categoryOptions.length === 0}
            onChange={(event) => update("category", event.target.value)}
            {...props}
          >
            {categoryOptions.length === 0 && (
              <option value={values.category}>{formatLabel(values.category)}</option>
            )}
            {categoryOptions.map((option) => (
              <option key={option.slug} value={option.slug}>
                {option.label}
              </option>
            ))}
          </Select>
        )}
      </FormField>

      <PhotoField
        previewUrl={previewUrl}
        loading={photo.kind === "keep" && existingPhoto.loading}
        error={shownPhotoError}
        onChoose={handleChoosePhoto}
        onRemove={() => {
          setPhotoError(null)
          setPhoto({ kind: "none" })
        }}
        disabled={submitting || readingPhoto}
      />

      <div className={styles.actions}>
        <Button type="submit" disabled={submitting || readingPhoto}>
          {submitting ? "Saving…" : submitLabel}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  )
}
