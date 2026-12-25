import type { Metadata } from 'next'

interface ShareImage { url: string; alt: string; width?: number; height?: number }

const size = { width: 1200, height: 630 }
/** Each page has its own picture. Apps for chats keep it, so a changed photo needs a new name. */
export const shareImages = {
  home: { url: '/opengraph-image.png', alt: 'Kliv IF. Judo för barn 7–12 år.', ...size },
  judo: { url: '/images/judo/dela-judo.jpg', alt: 'Kliv IF. Prova judo i Norsborg. Tre barn i judodräkt tittar åt samma håll.', ...size },
  freeHolidays: { url: '/images/events/dela-lovaktiviteter.jpg', alt: 'Kliv IF. Gratis på loven. Två pojkar och en ledare spelar fotboll.', ...size },
  holidays: { url: '/images/events/dela-prova-pa-loven.jpg', alt: 'Kliv IF. Prova på loven. Barn boxas med en ledare.', ...size },
}
/** A picture that lib/share-image.tsx draws from the page's own title. */
export const drawnImage = (url: string, title: string): ShareImage => ({ url, alt: `Kliv IF. ${title}`, ...size })

/** What every public page tells search engines and links in chats. */
export const pageMetadata = ({ title, path, image, ...text }: { title: string; description: string; path: string; image: ShareImage }): Metadata => {
  // The mark that keeps "7–12" on one line is only for our own pages.
  const description = text.description.replace(/\u2060/g, '')
  return {
    title: { absolute: `${title} | Kliv IF` }, // The template in the layout skips the start page.
    description,
    alternates: { canonical: path },
    openGraph: {
      title, description, url: path, siteName: 'Kliv IF', locale: 'sv_SE', type: 'website',
      images: image,
    },
  }
}
