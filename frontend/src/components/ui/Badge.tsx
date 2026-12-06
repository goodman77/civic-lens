import type { ReactNode } from "react"
import { cx } from "../../utils/classNames"
import styles from "./Badge.module.css"

export type BadgeTone = "neutral" | "accent" | "warning" | "info" | "success"

type BadgeProps = {
  tone?: BadgeTone
  /** "tag" is the small uppercase label used above headings; "pill" is used for statuses */
  variant?: "pill" | "tag"
  className?: string
  children: ReactNode
}

export default function Badge({ tone = "neutral", variant = "pill", className, children }: BadgeProps) {
  return <span className={cx(styles.badge, styles[variant], styles[tone], className)}>{children}</span>
}
