import type { Metadata, Viewport } from "next"
import { Familjen_Grotesk } from "next/font/google"
import type { ReactNode } from "react"
import { Footer } from "@/components/Footer"
import { Header } from "@/components/Header"
import { PageFocus } from "@/components/PageFocus"
import { StepFallback } from "@/components/StepFallback"
import { VisitCounter } from "@/components/VisitCounter"
import { siteUrl } from "@/lib/site"
import "./globals.css"

const familjen = Familjen_Grotesk({ subsets: ["latin"], variable: "--font-sans" })

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Kliv IF", template: "%s | Kliv IF" },
  twitter: { card: "summary_large_image" },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
}

export const viewport: Viewport = { viewportFit: "cover", themeColor: "#ffffff" }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="sv" className={familjen.variable}>
      <body>
        <a href="#innehall" className="skip">Hoppa till innehållet</a>
        <Header />
        <main id="innehall" tabIndex={-1}>{children}</main>
        <Footer />
        {/* After Header, which gives the focus back to its button when it closes the menu. */}
        <PageFocus />
        <StepFallback />
        {/* The script only exists on Vercel. */}
        {process.env.VERCEL && <VisitCounter />}
      </body>
    </html>
  )
}
