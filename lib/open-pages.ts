/**
 * A page is shown once more as it was after a change, and made anew after that. The site is that first visitor itself,
 * so that nobody else sees the old one. Says if every page answered.
 */
export async function openPages(origin: string, ...more: string[]): Promise<boolean> {
  const pages = await Promise.all(['/', '/lovaktiviteter', ...more].map(path =>
    fetch(`${origin}${path}`, { cache: 'no-store', signal: AbortSignal.timeout(20_000) }).then(({ ok }) => ok, () => false)))
  return pages.every(Boolean)
}
