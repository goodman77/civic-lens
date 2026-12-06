import { useEffect, useId, useRef, useState, type FormEvent } from "react"
import Icon from "../ui/Icon"
import styles from "./SearchBox.module.css"

type SearchBoxProps = {
  /** The search currently applied (usually from the URL) */
  value: string
  onChange: (value: string) => void
  label: string
  placeholder?: string
  maxLength?: number
}

const DEBOUNCE_MS = 300

// Search field for report lists. It applies the search a moment after typing stops (or at once on Enter),
// so the list isn't reloaded on every keystroke.
export default function SearchBox({ value, onChange, label, placeholder, maxLength = 100 }: SearchBoxProps) {
  const id = useId()
  const [text, setText] = useState(value)

  // Always call the newest onChange from the timer without restarting it
  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  })

  // The applied search changed from outside (Back button, "Clear search"): show it. Don't touch text the
  // person is still typing, such as a trailing space.
  const [appliedValue, setAppliedValue] = useState(value)
  if (value !== appliedValue) {
    setAppliedValue(value)
    if (text.trim() !== value) setText(value)
  }

  useEffect(() => {
    const trimmed = text.trim()
    if (trimmed === value) return
    const timer = setTimeout(() => onChangeRef.current(trimmed), DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [text, value])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onChange(text.trim())
  }

  const handleClear = () => {
    setText("")
    onChange("")
  }

  return (
    <form role="search" aria-label={label} className={styles.search} onSubmit={handleSubmit}>
      <label htmlFor={id} className="visually-hidden">
        {label}
      </label>
      <Icon name="search" size={20} className={styles.icon} />
      <input
        id={id}
        type="search"
        className={styles.input}
        value={text}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete="off"
        onChange={(event) => setText(event.target.value)}
      />
      {text && (
        <button type="button" className={styles.clear} onClick={handleClear}>
          <Icon name="close" size={18} />
          <span className="visually-hidden">Clear search</span>
        </button>
      )}
    </form>
  )
}
