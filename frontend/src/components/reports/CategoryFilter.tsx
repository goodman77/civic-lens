import { useId } from "react"
import { useCategories } from "../../hooks/useCategories"
import { formatLabel } from "../../utils/format"
import { Select } from "../ui/FormField"
import styles from "./CategoryFilter.module.css"

type CategoryFilterProps = {
  value: string
  onChange: (value: string) => void
}

// Narrows a report list to one category. "All categories" is the default.
// The options come from the server, so categories staff add show up here too.
export default function CategoryFilter({ value, onChange }: CategoryFilterProps) {
  const id = useId()
  const { categories } = useCategories()
  const known = value === "all" || categories.some((category) => category.slug === value)
  const options = known || categories.length === 0 ? categories : [...categories, { slug: value, label: formatLabel(value) }]

  return (
    <div className={styles.category}>
      <label htmlFor={id}>Category</label>
      <Select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="all">All categories</option>
        {options.map((category) => (
          <option key={category.slug} value={category.slug}>
            {category.label}
          </option>
        ))}
      </Select>
    </div>
  )
}
