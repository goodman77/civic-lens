// Joins class names, ignoring falsy values: cx("a", isOn && "b") -> "a b"
export const cx = (...parts: Array<string | false | null | undefined>): string =>
  parts.filter(Boolean).join(" ")
