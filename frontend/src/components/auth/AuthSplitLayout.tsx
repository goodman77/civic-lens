import type { ReactNode } from "react"
import Badge from "../ui/Badge"
import Icon from "../ui/Icon"
import styles from "./AuthSplitLayout.module.css"

const BENEFITS = ["Report issues in minutes", "Follow progress in one place", "Stay connected to your community"]

type AuthSplitLayoutProps = {
  /** The form side: it should start with the page's <h1> */
  children: ReactNode
}

/**
 * Two-panel layout for login, registration, and password help.
 * The form comes first in the page so screen readers and keyboards reach it immediately;
 * CSS shows the decorative panel on its left. The panel is hidden on phones to keep the form in focus.
 */
export default function AuthSplitLayout({ children }: AuthSplitLayoutProps) {
  return (
    <div className={styles.split}>
      <div className={styles.formSide}>
        <div className={styles.formInner}>{children}</div>
      </div>

      <aside className={styles.panel} aria-label="About CivicLens">
        <div className={styles.panelInner}>
          <Badge variant="tag" tone="accent">
            Community first
          </Badge>
          <p className={styles.panelTitle}>
            Your community.
            <br />
            <span className={styles.highlight}>Your impact.</span>
          </p>
          <ul className={styles.benefits}>
            {BENEFITS.map((benefit) => (
              <li key={benefit} className={styles.benefit}>
                <Icon name="check" size={20} className={styles.check} />
                {benefit}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  )
}
