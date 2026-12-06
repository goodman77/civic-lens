import styles from "./SkipLink.module.css"

// First focusable element on the page: lets keyboard users jump past the navigation
export default function SkipLink() {
  return (
    <a href="#main-content" className={styles.skip}>
      Skip to main content
    </a>
  )
}
