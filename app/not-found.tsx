"use client"

import Link from "next/link"
import { useLocale } from "@/components/providers/locale-provider"

export default function NotFound() {
  const { t } = useLocale()
  return (
    <main className="grid min-h-svh place-items-center bg-bone px-6 text-center">
      <div>
        <p className="eyebrow text-ink-soft">404</p>
        <h1 className="mt-3 font-display text-5xl">{t.notFound.title}</h1>
        <Link href="/" className="mt-8 inline-flex h-12 items-center rounded-full bg-ink px-6 font-medium text-paper">
          {t.notFound.home}
        </Link>
      </div>
    </main>
  )
}
