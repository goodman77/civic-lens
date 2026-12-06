import CtaBanner from "../components/layout/CtaBanner"
import PageHeader from "../components/layout/PageHeader"
import Section from "../components/layout/Section"
import CommunityMap from "../components/map/CommunityMap"
import FeatureCard from "../components/ui/FeatureCard"
import type { IconName } from "../components/ui/Icon"
import { usePageTitle } from "../hooks/usePageTitle"
import styles from "./AboutPage.module.css"

const VALUES: { icon: IconName; title: string; text: string }[] = [
  { icon: "eye", title: "Transparency", text: "Reports are visible and every one has a clear status, so people can see what is being worked on." },
  { icon: "users", title: "Community", text: "Everyone has a role. Residents are the first to notice what needs attention." },
  { icon: "shield", title: "Accountability", text: "Keeping local issues visible until they are resolved." },
]

export default function AboutPage() {
  usePageTitle("About")

  return (
    <>
      <PageHeader
        tag="About CivicLens"
        title={
          <>
            Stronger communities. <span className="accent-text">Together.</span>
          </>
        }
        lede="Connecting residents with the issues that matter most."
      />

      <Section tone="surface" labelledBy="mission-heading">
        <div className={styles.two}>
          <div>
            <h2 id="mission-heading">Giving every resident a voice.</h2>
            <p className="lede">
              CivicLens makes it easier to identify, report and track local problems. We believe everyone should have the tools to
              improve their community.
            </p>
          </div>
          <CommunityMap />
        </div>
      </Section>

      <Section labelledBy="values-heading">
        <h2 id="values-heading" className={styles.sectionTitle}>
          What we believe in
        </h2>
        <ul className={styles.grid}>
          {VALUES.map((value) => (
            <li key={value.title}>
              <FeatureCard icon={value.icon} title={value.title}>
                {value.text}
              </FeatureCard>
            </li>
          ))}
        </ul>
      </Section>

      <CtaBanner />
    </>
  )
}
