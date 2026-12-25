const headers = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'X-Frame-Options': 'DENY',
}

/** For everything but /admin, where Clerk loads its own scripts and frames, and pictures are sent to Cloudinary. */
const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js writes inline scripts into static pages, so only the source of script files can be limited.
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://res.cloudinary.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

const list = entries => Object.entries(entries).map(([key, value]) => ({ key, value }))

const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME

/** @type {import('next').NextConfig} */
module.exports = {
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    // 50 is for the big photo on the start page, which slow phones wait for.
    qualities: [50, 75],
    // Pictures that the administrator uploads, and nobody else's. The same as isAllowedImage() in lib/activities.ts.
    remotePatterns: cloud ? [{ protocol: 'https', hostname: 'res.cloudinary.com', pathname: `/${cloud}/image/upload/**` }] : [],
    // 31 days. A changed photo needs a new file name.
    minimumCacheTTL: 31 * 24 * 60 * 60,
  },
  // Google's ids have only letters, digits and _. Next.js fails on other addresses, such as a broken %E0, before a page can answer.
  rewrites: async () => ({ beforeFiles: [{ source: '/aktivitet/:id([^/]*[^\\w/][^/]*)/:file*', destination: '/finns-inte' }] }),
  // Addresses from before 2027, in bookmarks, search engines, shared links and phones.
  redirects: async () =>
    Object.entries({
      '/admin/dashboard': '/admin',
      '/admin/create-event': '/admin',
      '/manifest.json': '/manifest.webmanifest',
      '/transparant-vit.png': '/opengraph-image.png',
      '/apple-touch-icon.png': '/apple-icon.png',
      '/logo/:file': '/icon.svg',
    }).map(([source, destination]) => ({ source, destination, permanent: true })),
  headers: async () => [
    { source: '/:path*', headers: list(headers) },
    { source: '/((?!admin).*)', headers: list({ 'Content-Security-Policy': contentSecurityPolicy }) },
  ],
}
