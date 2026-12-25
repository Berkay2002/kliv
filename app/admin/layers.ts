/**
 * What lies on top of the list: the form, its preview, a question. Each has a step in the browser's history, so that the
 * phone's back button closes the top one and nothing else.
 */
const layers: (() => void)[] = []

function closeDownTo(depth: number) {
  while (layers.length > depth) layers.pop()!()
}

/** `whenClosed` runs once, however the layer closes. Gives a function that closes it, and all that lies on top of it. */
export function openLayer(whenClosed: () => void): () => void {
  layers.push(whenClosed)
  history.pushState({ layers: layers.length }, "")
  return () => {
    const depth = layers.indexOf(whenClosed)
    if (depth < 0) return
    const steps = layers.length - depth
    closeDownTo(depth) // At once. The browser's own step back comes a moment later, and then nothing is left to close.
    history.go(-steps)
  }
}

/** Follows the back button while the page is shown. */
export function followHistory(): () => void {
  // Otherwise the browser scrolls to an old place some moments after a step back, away from what the page wants to show.
  history.scrollRestoration = "manual"
  const settle = () => {
    const depth: number = history.state?.layers ?? 0
    closeDownTo(depth)
    // After Forward, or after the page was loaded again, there are steps without layers.
    if (depth > layers.length) history.go(layers.length - depth)
  }
  settle()
  addEventListener("popstate", settle)
  return () => {
    removeEventListener("popstate", settle)
    history.scrollRestoration = "auto"
    layers.length = 0
  }
}
