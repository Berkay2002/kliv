import { clerkMiddleware } from '@clerk/nextjs/server'
import { siteUrl } from './lib/site'

/** The addresses a sign-in may have been made on. Without this list, another site under klivif.se could reuse it. */
const authorizedParties =
  process.env.VERCEL_ENV === 'production' ? [siteUrl]
  : process.env.VERCEL_ENV === 'preview' ? [`https://${process.env.VERCEL_URL}`, `https://${process.env.VERCEL_BRANCH_URL}`]
  : [siteUrl, `http://localhost:${process.env.PORT || 3000}`]

// It only reads who is signed in. app/admin/page.tsx and lib/admin-auth.ts decide who gets in.
export default clerkMiddleware({ authorizedParties })

export const config = {
  // Only the routes that need a signed-in user. Clerk redirects first visits to its own domain,
  // so it must never run on public pages. A route that calls requireAdminAuth() must be listed here.
  matcher: ['/admin/:path*', '/api/admin/:path*', '/api/setup-calendar-watch', '/api/refresh-pages'],
}
