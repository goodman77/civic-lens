import type { ReactNode } from "react"
import { cx } from "../../utils/classNames"
import Container from "./Container"
import styles from "./Section.module.css"

type SectionProps = {
  /** Background: page color, white card color, soft green tint, or dark primary */
  tone?: "default" | "surface" | "tint" | "dark"
  id?: string
  /** Id of the heading that names this section, for screen readers */
  labelledBy?: string
  className?: string
  children: ReactNode
}

// A full-width band of page content with consistent vertical spacing
export default function Section({ tone = "default", id, labelledBy, className, children }: SectionProps) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={cx(styles.section, styles[tone], className)}>
      <Container>{children}</Container>
    </section>
  )
}
