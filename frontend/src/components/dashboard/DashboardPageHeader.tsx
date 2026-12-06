import type { ReactNode } from "react"
import styles from "./DashboardPageHeader.module.css"

type DashboardPageHeaderProps = {
  /** Small line above the title, such as "My workspace / Overview" */
  eyebrow?: string
  /** The page's single h1 */
  title: string
  /** Buttons shown beside the title, such as "New report" */
  actions?: ReactNode
}

// Title row at the top of every signed-in page
export default function DashboardPageHeader({ eyebrow, title, actions }: DashboardPageHeaderProps) {
  return (
    <header className={styles.header}>
      <div>
        {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
        <h1 className={styles.title}>{title}</h1>
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  )
}
