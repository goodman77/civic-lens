import type { ElementType, ReactNode } from "react"
import { cx } from "../../utils/classNames"
import styles from "./Container.module.css"

type ContainerProps = {
  as?: ElementType
  /** Narrow width for reading-focused content */
  narrow?: boolean
  className?: string
  children: ReactNode
}

// Centers content, caps its width, and applies the responsive page gutters
export default function Container({ as: Component = "div", narrow = false, className, children }: ContainerProps) {
  return <Component className={cx(styles.container, narrow && styles.narrow, className)}>{children}</Component>
}
