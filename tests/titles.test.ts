import type { Metadata } from 'next'
import { expect, it } from 'vitest'
import { trial } from '@/config/content'

type Page = { metadata?: Metadata; generateMetadata?: (props: object) => Promise<Metadata> }

/** Finds the pages by itself. /admin is not public, and an activity gets its title from the calendar. */
const files = import.meta.glob<Page>(['/app/**/page.tsx', '!/app/admin/**', '!/app/**/[[]*/**'])

it('gives every public page a title, a description and a share picture of its own', async () => {
  const pages = (
    await Promise.all(
      Object.entries(files).map(async ([file, load]) => {
        const page = await load()
        // The trial form shares its page with the contact form, but has its own address in search.
        const addresses = page.generateMetadata && file.startsWith(`/app${new URL(trial.href, 'https://x').pathname}/`) ? [{}, Object.fromEntries(new URL(trial.href, 'https://x').searchParams)] : [{}]
        return Promise.all(addresses.map(async query => ({
          file, ...(page.metadata ?? (await page.generateMetadata!({ searchParams: Promise.resolve(query) }))),
        })))
      }),
    )
  ).flat().filter(({ robots }) => !(robots && typeof robots === 'object' && robots.index === false))

  expect(pages.length).toBeGreaterThan(6)
  for (const key of ['title', 'description', 'picture'] as const) {
    const texts = pages.map(page => JSON.stringify(key === 'picture' ? (page.openGraph?.images as { url: string } | undefined)?.url : page[key]))
    expect(texts.filter((text, i) => !text || texts.indexOf(text) !== i), key).toEqual([])
  }
})
