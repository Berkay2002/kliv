"use client"

import { Logo } from "@/components/Logo"
import { errorPage } from "@/config/content"

/** When the layout itself fails. It can't count on the site's css or font, so it brings its own few lines,
 * and trying again loads the whole page. */
const css = `
  body { display: block; margin: 0; padding: 0 1.25rem 3rem; background: #fff; color: #000; font: 1.125rem/1.45 system-ui, sans-serif; }
  svg { display: block; width: 5rem; margin-bottom: 3rem; }
  h1 { margin: 0; font-size: 2.5rem; line-height: 1; letter-spacing: -0.03em; }
  p { margin: 1rem 0 1.5rem; }
  button { display: inline-block; min-height: 3.5rem; padding: 0 1.5rem; border: 0; border-radius: 0; background: #000; color: #fff; font: inherit; font-weight: 700; cursor: pointer; touch-action: manipulation; }
  button:focus-visible { outline: 3px solid #000; outline-offset: 4px; }
`

export default function GlobalError() {
  return (
    <html lang="sv">
      <head>
        <title>{`${errorPage.title} | Kliv IF`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>{css}</style>
      </head>
      <body>
        <Logo />
        <h1>{errorPage.title}</h1>
        <p>{errorPage.text}</p>
        <button type="button" onClick={() => location.reload()}>{errorPage.button}</button>
      </body>
    </html>
  )
}
