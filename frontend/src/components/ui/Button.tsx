import type { ButtonHTMLAttributes, ReactNode } from "react"
import { Link, type LinkProps } from "react-router-dom"
import { cx } from "../../utils/classNames"
import styles from "./Button.module.css"

type Variant = "primary" | "secondary" | "ghost" | "danger"
type Size = "md" | "sm"

type StyleProps = {
  variant?: Variant
  size?: Size
  fullWidth?: boolean
  children: ReactNode
}

const buttonClass = (
  { variant = "primary", size = "md", fullWidth }: Pick<StyleProps, "variant" | "size" | "fullWidth">,
  className?: string,
) => cx(styles.button, styles[variant], size === "sm" && styles.sm, fullWidth && styles.fullWidth, className)

type ButtonProps = StyleProps & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">

// A real <button>. Defaults to type="button" so it never submits a form by accident.
export function Button({ variant, size, fullWidth, className, type = "button", children, ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass({ variant, size, fullWidth }, className)} {...rest}>
      {children}
    </button>
  )
}

type ButtonLinkProps = StyleProps & Omit<LinkProps, "children">

// A router link that looks like a button. Use it for navigation, not actions.
export function ButtonLink({ variant, size, fullWidth, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClass({ variant, size, fullWidth }, className)} {...rest}>
      {children}
    </Link>
  )
}
