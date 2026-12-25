import type { Metadata } from 'next'

interface ShareImage { url: string; alt: string; width?: number; height?: number }

/** For the holiday activities, and for each one that has no picture of its own. Apps for chats keep it, so a new one needs a new name. */
export const holidayImage: ShareImage = {
  url: '/images/events/dela-lovaktiviteter.jpg', width: 1200, height: 630, alt: 'Kliv IF. Gratis på loven. Två pojkar och en ledare spelar fotboll.',
}

/** What every public page tells search engines and links in chats. `image` replaces the club's own share image. */
export const pageMetadata = ({ title, path, image, ...text }: { title: string; description: string; path: string; image?: ShareImage }): Metadata => {
  // The mark that keeps "7–12" on one line is only for our own pages.
  const description = text.description.replace(/\u2060/g, '')
  return {
    title: { absolute: `${title} | Kliv IF` }, // The template in the layout skips the start page.
    description,
    alternates: { canonical: path },
    openGraph: {
      title, description, url: path, siteName: 'Kliv IF', locale: 'sv_SE', type: 'website',
      images: image ?? { url: '/opengraph-image.png', width: 1200, height: 630, alt: 'Kliv IF. Judo för barn 7–12 år.' },
    },
  }
}
