/** Moves the focus, and the screen with it: Safari doesn't always scroll to what gets the focus. */
export function goTo(element: HTMLElement | null | undefined) {
  element?.focus()
  element?.scrollIntoView({ block: "nearest" })
  // The label and the message stand above the field.
  element?.closest(".field")?.scrollIntoView({ block: "nearest" })
}
