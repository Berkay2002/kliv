import type { Metadata } from 'next'

/** What every public page tells search engines and links in chats. The layout adds "| Kliv IF" and the share image. */
export const pageMetadata = ({ title, description, path }: { title: string; description: string; path: string }): Metadata => ({
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title, description, url: path, siteName: 'Kliv IF', locale: 'sv_SE', type: 'website' },
})
