import { createHash, timingSafeEqual } from 'node:crypto'
import { auth, currentUser } from '@clerk/nextjs/server'

/** True only when the signed-in user's verified primary address is ADMIN_USER_EMAIL. */
export async function isAuthorizedAdmin(): Promise<boolean> {
  const adminEmail = process.env.ADMIN_USER_EMAIL?.trim().toLowerCase()
  if (!adminEmail) {
    console.error('ADMIN_USER_EMAIL is not configured')
    return false
  }

  try {
    const { userId } = await auth()
    if (!userId) return false

    const email = (await currentUser())?.primaryEmailAddress
    return email?.verification?.status === 'verified' && email.emailAddress.toLowerCase() === adminEmail
  } catch (error) {
    console.error('Admin check failed:', error instanceof Error ? error.name : 'unknown error')
    return false
  }
}

/** Returns a 403 response for anyone but the administrator, otherwise null. */
export async function requireAdminAuth(): Promise<Response | null> {
  if (await isAuthorizedAdmin()) return null
  return Response.json({ error: 'Du är inte inloggad som administratör.' }, { status: 403 })
}

/** Compares two secrets without revealing by timing how much of them matches. */
export function secretsMatch(given: string | null, expected: string | undefined): boolean {
  if (!given || !expected) return false
  const digest = (value: string) => createHash('sha256').update(value).digest()
  return timingSafeEqual(digest(given), digest(expected))
}

/** Like requireAdminAuth(), but also lets a scheduled job in with `Authorization: Bearer <CRON_SECRET>`. */
export async function requireAdminOrCron(request: Request): Promise<Response | null> {
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret && secretsMatch(request.headers.get('authorization'), `Bearer ${cronSecret}`)) return null
  return requireAdminAuth()
}
