import type { ReactNode } from "react"
import styles from "./AuthForm.module.css"

type AuthHeaderProps = {
  /** The page's single h1 */
  title: string
  lede?: ReactNode
}

// Title block at the top of the form side of an auth page
export default function AuthHeader({ title, lede }: AuthHeaderProps) {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>{title}</h1>
      {lede && <p className={styles.lede}>{lede}</p>}
    </header>
  )
}
