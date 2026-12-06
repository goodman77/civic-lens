// Same limits as the backend (helpers/photoValidation.js). The server checks the file's bytes again.
export const PHOTO_MAX_BYTES = 2 * 1024 * 1024
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const
export const PHOTO_ACCEPT = PHOTO_TYPES.join(",")

// Returns a message for the person choosing the file, or null when the file can be used
export const checkPhotoFile = (file: File): string | null => {
  if (!(PHOTO_TYPES as readonly string[]).includes(file.type)) return "Choose a JPEG, PNG, or WebP image."
  if (file.size > PHOTO_MAX_BYTES) return "That photo is larger than 2 MB. Choose a smaller one."
  return null
}

// Reads the file as a data URL (for example "data:image/jpeg;base64,...") so it can be sent in the report's JSON
export const readPhotoAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error("Could not read the photo"))
    reader.readAsDataURL(file)
  })
