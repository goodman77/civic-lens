// A report photo arrives as a base64 data URL, for example "data:image/jpeg;base64,/9j/4AAQ...".
// Only JPEG, PNG, and WebP are accepted, and the file's own header bytes must match the type named in the URL.

const MAX_PHOTO_BYTES = 2 * 1024 * 1024
// Base64 makes the text about a third bigger than the file, plus the "data:...;base64," prefix
const MAX_PHOTO_TEXT_LENGTH = Math.ceil((MAX_PHOTO_BYTES * 4) / 3) + 100

const TYPE_MESSAGE = "Photo must be a JPEG, PNG, or WebP image"
const SIZE_MESSAGE = "Photo must be 2 MB or smaller"

const DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/

const HEADER_CHECKS = {
	"image/jpeg": (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
	"image/png": (bytes) => bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
	"image/webp": (bytes) => bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP",
}

// Returns { mimeType, data } (data is a Buffer) when valid, or { error } with a message for a 400 response.
function parsePhoto(value) {
	if (typeof value !== "string") return { error: TYPE_MESSAGE }
	if (value.length > MAX_PHOTO_TEXT_LENGTH) return { error: SIZE_MESSAGE }

	const match = DATA_URL.exec(value)
	if (!match) return { error: TYPE_MESSAGE }

	const [, mimeType, base64] = match
	const data = Buffer.from(base64, "base64")
	if (data.length === 0) return { error: TYPE_MESSAGE }
	if (data.length > MAX_PHOTO_BYTES) return { error: SIZE_MESSAGE }
	if (!HEADER_CHECKS[mimeType](data)) return { error: TYPE_MESSAGE }

	return { mimeType, data }
}

module.exports = { parsePhoto, MAX_PHOTO_BYTES }
