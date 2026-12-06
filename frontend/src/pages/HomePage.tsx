import { useRef } from "react"
import { isLoggedIn } from "../api/token"
import CtaBanner from "../components/layout/CtaBanner"
import Container from "../components/layout/Container"
import Section from "../components/layout/Section"
import CommunityMap from "../components/map/CommunityMap"
import Badge from "../components/ui/Badge"
import { Button, ButtonLink } from "../components/ui/Button"
import FeatureCard from "../components/ui/FeatureCard"
import Icon, { type IconName } from "../components/ui/Icon"
import { ISSUE_CATEGORIES } from "../constants/issueOptions"
import { useCategories } from "../hooks/useCategories"
import { usePageTitle } from "../hooks/usePageTitle"
import { ROUTES } from "../routes"
import { formatLabel } from "../utils/format"
import styles from "./HomePage.module.css"

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "search", title: "Spot an issue", text: "Notice a problem in your neighborhood, such as a pothole or a broken streetlight." },
  { icon: "fileText", title: "Submit a report", text: "Give it a clear title, pick a category, and describe what you saw." },
  { icon: "checkCircle", title: "Track progress", text: "Follow the status of your report as it moves from submitted to resolved." },
]

// One icon per category the application actually supports (see constants/issueOptions.ts)
const CATEGORY_ICONS: Record<string, IconName> = {
  pothole: "road",
  streetlight: "sun",
  graffiti: "pencil",
  unsafe_intersection: "alertTriangle",
  abandoned_property: "home",
  other: "moreHorizontal",
}

const FALLBACK_CATEGORIES = ISSUE_CATEGORIES.map((slug) => ({ slug, label: formatLabel(slug) }))

export default function HomePage() {
  usePageTitle()
  const signedIn = isLoggedIn()
  const { categories } = useCategories()
  const shownCategories = categories.length > 0 ? categories : FALLBACK_CATEGORIES
  const howRef = useRef<HTMLHeadingElement>(null)

  // Scroll to the "How it works" heading and move keyboard focus there
  const showHowItWorks = () => {
    const heading = howRef.current
    if (!heading) return
    heading.scrollIntoView()
    heading.focus({ preventScroll: true })
  }

  return (
    <>
      <section aria-labelledby="hero-heading" className={styles.hero}>
        <Container className={styles.heroInner}>
          <div>
            <Badge variant="tag" tone="accent">
              A better community starts with you
            </Badge>
            <h1 id="hero-heading" className={styles.heroTitle}>
              Small actions.
              <br />
              <span className="accent-text">Better communities.</span>
            </h1>
            <p className={`lede ${styles.heroText}`}>
              Report local issues, track their progress, and help make your neighborhood a safer, cleaner place to live.
            </p>
            <div className={styles.actions}>
              <ButtonLink to={signedIn ? ROUTES.newReport : ROUTES.login}>
                Report an issue
                <Icon name="arrowRight" size={18} />
              </ButtonLink>
              <Button variant="secondary" onClick={showHowItWorks}>
                How it works
              </Button>
            </div>
          </div>
          <CommunityMap />
        </Container>
      </section>

      <Section tone="surface" labelledBy="how-heading">
        <h2 id="how-heading" ref={howRef} tabIndex={-1} className={styles.sectionTitle}>
          Make a difference in three steps
        </h2>
        <ol className={styles.grid}>
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <FeatureCard icon={step.icon} title={step.title} step={index + 1}>
                {step.text}
              </FeatureCard>
            </li>
          ))}
        </ol>
      </Section>

      <Section labelledBy="categories-heading">
        <h2 id="categories-heading" className={styles.sectionTitle}>
          What can you report?
        </h2>
        <ul className={`${styles.grid} ${styles.gridCompact}`}>
          {shownCategories.map((category) => (
            <li key={category.slug}>
              <FeatureCard
                icon={CATEGORY_ICONS[category.slug] ?? "moreHorizontal"}
                title={category.label}
                layout="compact"
              />
            </li>
          ))}
        </ul>
      </Section>

      <CtaBanner />
    </>
  )
}
