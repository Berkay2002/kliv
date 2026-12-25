import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isAdminPage = createRouteMatcher(['/admin(.*)'])

export default clerkMiddleware(async (auth, req) => {
  // API routes answer 403 themselves (lib/admin-auth.ts); pages send the visitor to sign-in.
  if (isAdminPage(req)) await auth.protect()
})

export const config = {
  // Only the routes that need a signed-in user. Clerk redirects first visits to its own domain,
  // so it must never run on public pages. A route that calls requireAdminAuth() must be listed here.
  matcher: ['/admin/:path*', '/api/admin/:path*', '/api/setup-calendar-watch', '/api/refresh-pages'],
}
