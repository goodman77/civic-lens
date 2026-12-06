// Same rule as the backend (backend/src/helpers/authValidation.js). The server still checks it; this gives instant feedback.
export const NAME_MAX = 100

export const NAME_RULES = `Use letters and spaces only, up to ${NAME_MAX} characters.`

export const isValidName = (name: string): boolean => /^[a-zA-Z\s]+$/.test(name) && name.length <= NAME_MAX
