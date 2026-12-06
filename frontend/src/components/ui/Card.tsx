import type { ElementType, ReactNode } from "react"
import { cx } from "../../utils/classNames"
import styles from "./Card.module.css"

type CardProps = {
  /** Pick the element that fits the content, for example "article" for a standalone item */
  as?: ElementType
  /** Remove inner padding, for content that goes edge to edge such as a map */
  flush?: boolean
  className?: string
  children: ReactNode
}

export default function Card({ as: Component = "div", flush = false, className, children }: CardProps) {
  return <Component className={cx(styles.card, flush && styles.flush, className)}>{children}</Component>
}
