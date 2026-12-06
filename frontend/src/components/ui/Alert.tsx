import type { ReactNode } from "react"
import { cx } from "../../utils/classNames"
import Icon, { type IconName } from "./Icon"
import styles from "./Alert.module.css"

type Tone = "error" | "success" | "info" | "warning"

const TONE_ICON: Record<Tone, IconName> = {
  error: "alertCircle",
  success: "checkCircle",
  info: "info",
  warning: "alertTriangle",
}

type AlertProps = {
  tone?: Tone
  title?: string
  className?: string
  children: ReactNode
}

// Errors interrupt screen readers (role="alert"); other tones are announced politely (role="status")
export default function Alert({ tone = "info", title, className, children }: AlertProps) {
  return (
    <div className={cx(styles.alert, styles[tone], className)} role={tone === "error" ? "alert" : "status"}>
      <Icon name={TONE_ICON[tone]} size={20} className={styles.icon} />
      <div className={styles.body}>
        {title && <strong className={styles.title}>{title}</strong>}
        <div>{children}</div>
      </div>
    </div>
  )
}
