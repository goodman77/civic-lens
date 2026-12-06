import { Link } from "react-router-dom"
import type { BadgeTone } from "../ui/Badge"
import Card from "../ui/Card"
import Icon, { type IconName } from "../ui/Icon"
import styles from "./StatCard.module.css"

type StatCardProps = {
  icon: IconName
  label: string
  /** null shows a dash while the number is loading */
  value: number | null
  tone?: BadgeTone
  /** When set, the whole card is a link, for example to the matching list of reports */
  to?: string
}

// One headline number with an icon. Meant to be placed inside a list item.
export default function StatCard({ icon, label, value, tone = "neutral", to }: StatCardProps) {
  const card = (
    <Card className={styles.card}>
      <span className={`${styles.chip} ${styles[tone]}`}>
        <Icon name={icon} size={22} />
      </span>
      <p className={styles.text}>
        <strong className={styles.value}>{value ?? "–"}</strong>
        <span className={styles.label}>{label}</span>
      </p>
      {to && <Icon name="arrowRight" size={18} className={styles.arrow} />}
    </Card>
  )

  if (!to) return card

  return (
    <Link to={to} className={styles.link}>
      {card}
      <span className="visually-hidden">View these reports</span>
    </Link>
  )
}
