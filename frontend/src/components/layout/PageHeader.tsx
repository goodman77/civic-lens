import type { ReactNode } from "react"
import Badge from "../ui/Badge"
import Container from "./Container"
import styles from "./PageHeader.module.css"

type PageHeaderProps = {
  /** Small label above the title */
  tag?: string
  /** The page's single h1. Wrap a word in <span className="accent-text"> for the green highlight. */
  title: ReactNode
  lede?: ReactNode
}

// Tinted, centered intro band at the top of content pages
export default function PageHeader({ tag, title, lede }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <Container narrow className={styles.inner}>
        {tag && <Badge variant="tag" tone="accent">{tag}</Badge>}
        <h1 className={styles.title}>{title}</h1>
        {lede && <p className={`lede ${styles.lede}`}>{lede}</p>}
      </Container>
    </header>
  )
}
