import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react"
import { cx } from "../../utils/classNames"
import styles from "./FormField.module.css"

// Props that FormField hands to the control so label, hint, and error are linked for screen readers
export type FieldControlProps = {
  id: string
  required?: boolean
  "aria-describedby"?: string
  "aria-invalid"?: true
}

type FormFieldProps = {
  label: string
  hint?: ReactNode
  error?: string | null
  required?: boolean
  className?: string
  children: (controlProps: FieldControlProps) => ReactNode
}

/**
 * Label + control + hint + error.
 *
 *   <FormField label="Email" required error={error}>
 *     {(props) => <Input type="email" {...props} />}
 *   </FormField>
 */
export function FormField({ label, hint, error, required, className, children }: FormFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined

  return (
    <div className={cx(styles.field, className)}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {required && (
          <span className={styles.required} aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>

      {children({
        id,
        required: required || undefined,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
      })}

      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(styles.control, className)} {...rest} />
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(styles.control, styles.textarea, className)} {...rest} />
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx(styles.control, className)} {...rest}>
      {children}
    </select>
  )
}
