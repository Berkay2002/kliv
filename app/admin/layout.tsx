import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { ClerkProvider } from '@clerk/nextjs'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { robots: { index: false, follow: false } }

/** Clerk is loaded for the admin pages only, so public visitors never meet it. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <ClerkProvider>{children}</ClerkProvider>
}
