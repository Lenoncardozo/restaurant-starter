import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Hero } from "@/components/site/hero"
import { HeroPreview } from "@/components/site/hero-previews"
import { PREVIEWS, type PreviewId } from "@/components/site/hero-previews/list"
import { MenuSection } from "@/components/site/menu-section"
import { Showcase } from "@/components/site/showcase"
import { Story } from "@/components/site/story"
import { Visit } from "@/components/site/visit"

/* Temporary: compares mobile Hero candidates. Delete once one is chosen. */

export const metadata: Metadata = { robots: { index: false, follow: false } }

/** The five pages are known at build time, so blocking on the id is fine. */
export const instant = false

export function generateStaticParams() {
  return PREVIEWS.map((p) => ({ v: p.id }))
}

export default async function HeroPreviewPage({ params }: PageProps<"/previa/[v]">) {
  const { v } = await params
  if (!PREVIEWS.some((p) => p.id === v)) notFound()
  return (
    <>
      <HeroPreview id={v as PreviewId} />
      {/* Tablet and desktop keep the current Hero. */}
      <div className="max-md:hidden">
        <Hero />
      </div>
      <Showcase />
      <MenuSection />
      <Story />
      <Visit />
    </>
  )
}
