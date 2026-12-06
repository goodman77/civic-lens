import type { ReactNode } from "react"
import Icon, { type IconName } from "./Icon"
import styles from "./EmptyState.module.css"

type EmptyStateProps = {
  icon?: IconName
  title: string
  description?: string
  /** Usually a ButtonLink that offers the next step */
  action?: ReactNode
}

export default function EmptyState({ icon = "info", title, description, action }: EmptyStateProps) {
  return (
    <div className={styles.empty}>
      <span className={styles.icon}>
        <Icon name={icon} size={24} />
      </span>
      <h3 className={styles.title}>{title}</h3>
      {description && <p className={styles.description}>{description}</p>}
      {action}
    </div>
  )
}
