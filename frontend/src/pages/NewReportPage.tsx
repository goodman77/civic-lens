import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { createIssue } from "../api/issues"
import DashboardPageHeader from "../components/dashboard/DashboardPageHeader"
import ReportForm from "../components/reports/ReportForm"
import Card from "../components/ui/Card"
import { usePageTitle } from "../hooks/usePageTitle"
import { ROUTES } from "../routes"
import type { NewIssue } from "../types/models"
import styles from "./NewReportPage.module.css"

export default function NewReportPage() {
  usePageTitle("New report")
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (values: NewIssue) => {
    setError(null)
    setSubmitting(true)
    try {
      const data = await createIssue(values)
      // Open the new report so the user sees it was saved
      navigate(ROUTES.report(data.issue.id), { state: { created: true } })
    } catch (err) {
      // The server's validation message (for example "Title is required") is shown as-is
      setError(err instanceof Error ? err.message : "Could not submit the report. Please try again.")
      setSubmitting(false)
    }
  }

  return (
    <>
      <DashboardPageHeader eyebrow="My workspace / Reports" title="Report an issue" />

      <Card as="section" className={styles.card}>
        <p className={styles.intro}>Describe what you noticed. Clear details help the problem get fixed faster.</p>
        <ReportForm
          submitLabel="Submit report"
          submitting={submitting}
          error={error}
          onSubmit={handleSubmit}
          onCancel={() => navigate(ROUTES.reports)}
        />
      </Card>
    </>
  )
}
