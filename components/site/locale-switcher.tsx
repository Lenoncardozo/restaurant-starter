"use client"

import type { ReactNode } from "react"
import { useLocale } from "@/components/providers/locale-provider"
import { LOCALES, type Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

/* Flags are drawn as SVG because Windows does not render flag emoji. */
const flag = (children: ReactNode) => (
  <svg viewBox="0 0 28 20" aria-hidden className="h-full w-full">
    {children}
  </svg>
)

const FLAGS: Record<Locale, ReactNode> = {
  pt: flag(
    <>
      <rect width="28" height="20" fill="#009c3b" />
      <path d="M14 2.4 25.4 10 14 17.6 2.6 10z" fill="#ffdf00" />
      <circle cx="14" cy="10" r="4.4" fill="#002776" />
      <path d="M9.8 8.9c3-.6 5.9.1 8.3 2" stroke="#fff" strokeWidth=".9" fill="none" />
    </>,
  ),
  en: flag(
    <>
      <rect width="28" height="20" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((i) => (
        <rect key={i} y={(i * 20) / 13} width="28" height={20 / 13} fill="#b22234" />
      ))}
      <rect width="12.5" height={(7 * 20) / 13} fill="#3c3b6e" />
      {[2, 4.8, 7.6, 10.4].flatMap((x) => [2, 5.3, 8.6].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r=".7" fill="#fff" />))}
    </>,
  ),
  es: flag(
    <>
      <rect width="28" height="20" fill="#aa151b" />
      <rect y="5" width="28" height="10" fill="#f1bf00" />
    </>,
  ),
}

const NAMES: Record<Locale, string> = { pt: "Português (Brasil)", en: "English (US)", es: "Español (España)" }

export function LocaleSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, t } = useLocale()
  return (
    <div role="group" aria-label={t.language} className={cn("flex items-center", className)}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLocale(l)}
          aria-pressed={locale === l}
          aria-label={NAMES[l]}
          title={NAMES[l]}
          lang={l}
          className="grid h-11 w-8 place-items-center"
        >
          <span
            className={cn(
              "block h-4 w-[1.4rem] overflow-hidden rounded-[3px] ring-1 transition",
              locale === l ? "ring-2 ring-ink ring-offset-2 ring-offset-bone" : "opacity-55 ring-ink/15 hover:opacity-100",
            )}
          >
            {FLAGS[l]}
          </span>
        </button>
      ))}
    </div>
  )
}
