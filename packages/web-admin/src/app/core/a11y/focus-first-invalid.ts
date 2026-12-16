export function focusFirstInvalid(container: HTMLElement): boolean {
  const field = container.querySelector<HTMLElement>('[aria-invalid="true"]')
  if (!field) return false
  field.focus()
  return true
}
