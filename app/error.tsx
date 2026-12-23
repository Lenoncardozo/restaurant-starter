"use client"

import { useLocale } from "@/components/providers/locale-provider"

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useLocale()
  return (
    <main className="grid min-h-svh place-items-center bg-bone px-6 text-center">
      <div>
        <h1 className="font-display text-4xl">{t.errorPage.title}</h1>
        <p className="mt-3 text-ink-soft">{t.errorPage.text}</p>
        <button type="button" onClick={reset} className="mt-8 h-12 rounded-full bg-ink px-6 font-medium text-paper">
          {t.errorPage.retry}
        </button>
      </div>
    </main>
  )
}
