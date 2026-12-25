import type { MetadataRoute } from 'next'
import { organizationInfo } from '@/config/content'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: organizationInfo.name,
    short_name: organizationInfo.shortName,
    lang: 'sv',
    start_url: '/',
    display: 'browser',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [192, 512].map(size => ({ src: `/icon-${size}x${size}.png`, sizes: `${size}x${size}`, type: 'image/png' })),
  }
}
