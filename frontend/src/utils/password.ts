// Same rule as the backend (backend/src/helpers/authValidation.js). The server still checks it; this gives instant feedback.
const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/

export const PASSWORD_RULES =
  "At least 8 characters, with an uppercase letter, a lowercase letter, a number, and one of these: @ $ ! % * ? &"

export const isValidPassword = (password: string): boolean => PASSWORD_PATTERN.test(password)

const LOWER = "abcdefghijkmnopqrstuvwxyz"
const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ"
const DIGITS = "23456789"
const SPECIAL = "@$!%*?&"

const pick = (characters: string): string => characters[crypto.getRandomValues(new Uint32Array(1))[0] % characters.length]

/**
 * A random temporary password that passes the rule above (12 characters, easy-to-read letters only).
 * It is for an admin to hand to a new account holder, who should change it in Settings.
 */
export const generateTemporaryPassword = (): string => {
  const all = LOWER + UPPER + DIGITS + SPECIAL
  const characters = [pick(LOWER), pick(UPPER), pick(DIGITS), pick(SPECIAL)]
  while (characters.length < 12) characters.push(pick(all))
  // Shuffle so the four guaranteed characters are not always first
  for (let i = characters.length - 1; i > 0; i -= 1) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1)
    ;[characters[i], characters[j]] = [characters[j], characters[i]]
  }
  return characters.join("")
}
