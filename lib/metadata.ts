import type { Metadata } from 'next'

/** What every public page tells search engines and links in chats. `image` replaces the club's own share image. */
export const pageMetadata = ({ title, description, path, image }: { title: string; description: string; path: string; image?: { url: string; alt: string } }): Metadata => ({
  title: { absolute: `${title} | Kliv IF` }, // The template in the layout skips the start page.
  description,
  alternates: { canonical: path },
  openGraph: {
    title, description, url: path, siteName: 'Kliv IF', locale: 'sv_SE', type: 'website',
    images: image ?? { url: '/opengraph-image.png', width: 1200, height: 630, alt: 'Kliv IF. Judo för barn 7–12 år.' },
  },
})
