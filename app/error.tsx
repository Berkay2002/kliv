"use client"

import { PageHead } from "@/components/PageHead"
import { errorPage } from "@/config/content"

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <PageHead title={errorPage.title} text={errorPage.text}>
      <button type="button" className="btn btn-black" onClick={retry}><span>{errorPage.button}</span></button>
    </PageHead>
  )
}
