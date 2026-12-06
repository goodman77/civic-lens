/**
 * After a failed submit, move keyboard focus to the first field that has an error, so people using a
 * keyboard or screen reader land on the problem (browsers do this by themselves only for native validation).
 * Runs one tick later so React has already rendered the aria-invalid attributes.
 */
export function focusFirstInvalidField(form: HTMLFormElement): void {
  setTimeout(() => {
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, 0)
}
