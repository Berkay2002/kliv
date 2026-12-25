/**
 * What lies on top of the list: the form, its preview, a question. Each has a step in the browser's history, so that the
 * phone's back button closes the top one and nothing else.
 */
const layers: (() => void)[] = []

/** The last press, and whether a layer has opened or closed since then. */
let pressed = { x: 0, y: 0, time: -Infinity, hasChanged: false }

/** The second tap of a double tap would land on what the first one uncovered, for example on a picture in the form. */
function stopSecondTap(event: MouseEvent) {
  const isKeyboard = event.detail === 0
  const isSecond = pressed.hasChanged && event.timeStamp - pressed.time < 500 && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) < 40
  if (isKeyboard) return
  if (isSecond) {
    event.preventDefault()
    event.stopImmediatePropagation()
  } else if (event.type === "click") pressed = { x: event.clientX, y: event.clientY, time: event.timeStamp, hasChanged: false }
}

function closeDownTo(depth: number) {
  if (layers.length > depth) pressed.hasChanged = true
  while (layers.length > depth) layers.pop()!()
}

const depthInHistory = (): number => history.state?.layers ?? 0
/** The browser takes a step some moments after it is asked to, and two at once would count wrong. */
let isStepping = false

/** Takes the browser to the step of the top layer, after layers were closed by a button, after Forward or after a new load. */
function stepBack() {
  const steps = depthInHistory() - layers.length
  if (isStepping || steps <= 0) return
  isStepping = true
  history.go(-steps)
}

/** A step without anything to see: Back during a save stays on the page. Gives a function that takes the step away, if nothing lies on it. */
export function holdPage(): () => void {
  const nothing = () => {}
  const close = openLayer(nothing)
  return () => { if (layers.at(-1) === nothing) close() }
}

/** `whenClosed` runs once, however the layer closes. Gives a function that closes it, and all that lies on top of it. */
export function openLayer(whenClosed: () => void): () => void {
  pressed.hasChanged = true
  layers.push(whenClosed)
  history.pushState({ layers: layers.length }, "")
  return () => {
    const depth = layers.indexOf(whenClosed)
    if (depth < 0) return
    closeDownTo(depth) // At once, before the browser has taken its steps.
    stepBack()
  }
}

/** Follows the back button while the page is shown. */
export function followHistory(): () => void {
  // Otherwise the browser scrolls to an old place some moments after a step back, away from what the page wants to show.
  history.scrollRestoration = "manual"
  const settle = () => {
    isStepping = false
    closeDownTo(depthInHistory())
    stepBack()
  }
  settle()
  addEventListener("popstate", settle)
  // The focus moves on mousedown, the rest happens on click.
  for (const type of ["mousedown", "click"] as const) addEventListener(type, stopSecondTap, true)
  return () => {
    removeEventListener("popstate", settle)
    history.scrollRestoration = "auto"
    for (const type of ["mousedown", "click"] as const) removeEventListener(type, stopSecondTap, true)
    layers.length = 0
  }
}
