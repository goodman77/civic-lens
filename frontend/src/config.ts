// Address that receives messages from the Contact page.
// Set VITE_CONTACT_EMAIL in frontend/.env (local dev) or pass --build-arg VITE_CONTACT_EMAIL=... (Docker) to use a real mailbox.
// The fallback uses the reserved ".test" domain, so no stranger can receive mail by accident.
export const CONTACT_EMAIL: string = import.meta.env.VITE_CONTACT_EMAIL || "contact@civiclens.test"
