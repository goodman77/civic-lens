import type { ReactNode } from "react"
import { cx } from "../../utils/classNames"
import Card from "./Card"
import Icon, { type IconName } from "./Icon"
import styles from "./FeatureCard.module.css"

type FeatureCardProps = {
  icon: IconName
  title: string
  /** Optional step number shown before the title, for ordered "how it works" lists */
  step?: number
  /** "compact" is a single row with the icon beside the title, used for short labels */
  layout?: "stacked" | "compact"
  className?: string
  children?: ReactNode
}

// Icon chip + title + short text. Used for steps, values, and report categories.
// Renders an <li>-friendly <article>; put it inside a list when there are several.
export default function FeatureCard({ icon, title, step, layout = "stacked", className, children }: FeatureCardProps) {
  return (
    <Card as="article" className={cx(styles.card, layout === "compact" && styles.compact, className)}>
      <span className={styles.chip}>
        <Icon name={icon} size={layout === "compact" ? 20 : 24} />
      </span>
      <div className={styles.body}>
        <h3 className={styles.title}>
          {step !== undefined && <span className="visually-hidden">Step {step}: </span>}
          {title}
        </h3>
        {children && <p className={styles.text}>{children}</p>}
      </div>
    </Card>
  )
}
