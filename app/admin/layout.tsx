import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { ClerkProvider, SignOutButton } from '@clerk/nextjs'
import { Logo } from '@/components/Logo'
import { organizationInfo } from '@/config/content'
import './admin.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Aktiviteter', robots: { index: false, follow: false } }

/** Clerk is loaded for the admin pages only, so public visitors never meet it. admin.css hides the public header and footer. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider>
      <div className="admin">
        <div className="header">
          {/* Not Link: the browser would show the pages it has kept, without what was saved here. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="header-logo" aria-label={`${organizationInfo.shortName}, till webbplatsen`}>
            <Logo />
            {organizationInfo.shortName}
          </a>
          <SignOutButton redirectUrl="/"><button type="button" className="link admin-out">Logga ut</button></SignOutButton>
        </div>
        {children}
      </div>
    </ClerkProvider>
  )
}
