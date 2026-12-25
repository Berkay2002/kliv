import { aboutPage, contactPage } from "@/config/content"
import { privacyPolicy, terms } from "@/config/legal"
import { shareImage } from "@/lib/share-image"

/** The pages without a photo of their own. Their picture is drawn from their title when the site is built. */
const images = {
  "om-oss.png": { title: aboutPage.title },
  "kontakt.png": { title: contactPage.title },
  "prova.png": { title: contactPage.trial.title, look: "trial" },
  "villkor.png": { title: terms.title, look: "sage" },
  "uppgifter.png": { title: privacyPolicy.title, look: "black" },
} as const

export const dynamicParams = false
export const generateStaticParams = () => Object.keys(images).map((name) => ({ name }))

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  return shareImage(images[(await params).name as keyof typeof images])
}
