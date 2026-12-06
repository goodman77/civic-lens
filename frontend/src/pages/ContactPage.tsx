import { useState, type FormEvent } from "react"
import PageHeader from "../components/layout/PageHeader"
import Section from "../components/layout/Section"
import Alert from "../components/ui/Alert"
import { Button } from "../components/ui/Button"
import Card from "../components/ui/Card"
import { FormField, Input, Select, Textarea } from "../components/ui/FormField"
import Icon from "../components/ui/Icon"
import { CONTACT_EMAIL } from "../config"
import { usePageTitle } from "../hooks/usePageTitle"
import styles from "./ContactPage.module.css"

const SUBJECTS = ["General inquiry", "Technical support", "Feedback"]
const MESSAGE_MAX_LENGTH = 1500

// The site has no mail service, so the form prepares an email in the visitor's own email app.
// Nothing is sent from CivicLens, and nothing is stored.
const buildMailtoUrl = (name: string, email: string, subject: string, message: string): string => {
  const body = `${message}\r\n\r\n--\r\n${name}\r\n${email}`
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`[CivicLens] ${subject}`)}&body=${encodeURIComponent(body)}`
}

export default function ContactPage() {
  usePageTitle("Contact")
  const [prepared, setPrepared] = useState(false)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const field = (key: string) => String(data.get(key) ?? "").trim()

    window.location.href = buildMailtoUrl(field("name"), field("email"), field("subject"), field("message"))
    setPrepared(true)
  }

  return (
    <>
      <PageHeader title="We’d love to hear from you." lede="Questions, suggestions or feedback?" />

      <Section tone="surface" labelledBy="connect-heading">
        <div className={styles.two}>
          <div className={styles.info}>
            <h2 id="connect-heading">Let’s connect</h2>
            <p className="lede">Contact us for account and platform assistance.</p>

            <p className={styles.email}>
              <Icon name="mail" size={20} />
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            </p>

            <Alert tone="warning" title="Reporting an emergency?">
              CivicLens is not an emergency service. Contact emergency services for immediate danger.
            </Alert>
          </div>

          <Card>
            <h2 id="message-heading">Send a message</h2>
            <form onSubmit={handleSubmit} className={styles.form}>
              <FormField label="Full name" required>
                {(props) => <Input name="name" autoComplete="name" maxLength={100} {...props} />}
              </FormField>

              <FormField label="Email" required>
                {(props) => <Input name="email" type="email" autoComplete="email" maxLength={254} {...props} />}
              </FormField>

              <FormField label="Subject">
                {(props) => (
                  <Select name="subject" {...props}>
                    {SUBJECTS.map((subject) => (
                      <option key={subject}>{subject}</option>
                    ))}
                  </Select>
                )}
              </FormField>

              <FormField label="Message" required>
                {(props) => <Textarea name="message" rows={5} maxLength={MESSAGE_MAX_LENGTH} {...props} />}
              </FormField>

              <Button type="submit">
                <Icon name="send" size={18} />
                Send message
              </Button>
            </form>

            {prepared && (
              <Alert tone="info" className={styles.notice}>
                Your email app should open with this message ready to send. Nothing is sent until you press Send there. If
                nothing opened, write to us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
              </Alert>
            )}
          </Card>
        </div>
      </Section>
    </>
  )
}
