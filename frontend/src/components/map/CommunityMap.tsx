import styles from "./CommunityMap.module.css"

// Pin positions and status colors (match the status badge colors)
const PINS = [
  { x: 105, y: 74, color: "var(--pin-resolved)" },
  { x: 250, y: 80, color: "var(--pin-submitted)" },
  { x: 190, y: 145, color: "var(--pin-progress)" },
  { x: 350, y: 165, color: "var(--pin-resolved)" },
]

const LEGEND = [
  { label: "Submitted", color: "var(--pin-submitted)" },
  { label: "In progress", color: "var(--pin-progress)" },
  { label: "Resolved", color: "var(--pin-resolved)" },
]

// Decorative illustration of how issues appear on the community map.
// It is NOT real map data and is labeled as such; the working map arrives in a later phase.
export default function CommunityMap() {
  return (
    <figure className={styles.figure}>
      <svg viewBox="0 0 440 240" preserveAspectRatio="xMidYMid slice" className={styles.map} aria-hidden="true" focusable="false">
        <rect width="440" height="240" fill="#e7ede5" />
        <g fill="#cde2cd">
          <rect x="10" y="10" width="90" height="65" rx="8" />
          <rect x="280" y="20" width="140" height="60" rx="8" />
          <rect x="130" y="160" width="100" height="70" rx="8" />
        </g>
        <g stroke="#ffffff" strokeWidth="14" fill="none">
          <path d="M0 90L440 110M0 190L440 200M110 0L80 240M250 0L230 240M360 0L330 240M0 240L440 0" />
        </g>
        {PINS.map((pin) => (
          <g key={`${pin.x}-${pin.y}`} transform={`translate(${pin.x},${pin.y})`}>
            <path d="M0 18C-5 8-13 3-13-5a13 13 0 0 1 26 0C13 3 5 8 0 18Z" fill={pin.color} stroke="#ffffff" strokeWidth="2" />
            <circle cy="-5" r="4" fill="#ffffff" />
          </g>
        ))}
      </svg>
      <figcaption className={styles.caption}>
        <strong>Community issue map</strong>
        <span className={styles.note}>Illustration with sample locations, not real reports.</span>
        <ul className={styles.legend} aria-label="Pin colors">
          {LEGEND.map((item) => (
            <li key={item.label} className={styles.legendItem}>
              <span className={styles.dot} style={{ background: item.color }} aria-hidden="true" />
              {item.label}
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  )
}
