import { Link } from "react-router-dom"
import { ROUTES } from "../../routes"
import { cx } from "../../utils/classNames"
import Icon from "../ui/Icon"
import styles from "./Brand.module.css"

type BrandProps = {
  to?: string
  /** Light text for use on the dark primary background */
  inverted?: boolean
  className?: string
  onClick?: () => void
}

export default function Brand({ to = ROUTES.home, inverted = false, className, onClick }: BrandProps) {
  return (
    <Link to={to} onClick={onClick} className={cx(styles.brand, inverted && styles.inverted, className)}>
      <Icon name="lens" size={28} className={styles.mark} />
      <span>
        Civic<span className={styles.accent}>Lens</span>
      </span>
    </Link>
  )
}
