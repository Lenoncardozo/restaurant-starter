"use client"

import type { ReactNode } from "react"
import type { ContentLang, Translations } from "@/lib/types"

const LANGS: { id: ContentLang; label: string }[] = [
  { id: "en", label: "Inglês" },
  { id: "es", label: "Espanhol" },
]

/** Compare form data ignoring key order: saving returns the same values in another order. */
export function sameData(a: unknown, b: unknown) {
  const stable = (v: unknown) =>
    JSON.stringify(v, (_key, x) =>
      x && typeof x === "object" && !Array.isArray(x)
        ? Object.fromEntries(Object.entries(x).sort(([m], [n]) => m.localeCompare(n)))
        : x,
    )
  return stable(a) === stable(b)
}

/**
 * One collapsible block per language. A field left empty shows the Portuguese
 * text on the website, so nothing ever appears blank.
 */
export function TranslationFields<T extends object>({
  value,
  onChange,
  children,
}: {
  value: Translations<T> | undefined
  onChange: (next: Translations<T>) => void
  children: (text: Partial<T>, set: (patch: Partial<T>) => void, lang: ContentLang, label: string) => ReactNode
}) {
  return (
    <div className="space-y-2">
      {LANGS.map(({ id, label }) => {
        const text: Partial<T> = value?.[id] ?? {}
        const set = (patch: Partial<T>) => onChange({ ...value, [id]: { ...text, ...patch } })
        return (
          <details key={id} className="rounded-2xl ring-1 ring-ink/12">
            <summary className="cursor-pointer px-4 py-3 text-sm font-medium">Tradução: {label}</summary>
            <div className="space-y-4 px-4 pb-4">
              <p className="text-xs text-ink-soft">Campo vazio mostra o texto em português no site.</p>
              {children(text, set, id, label)}
            </div>
          </details>
        )
      })}
    </div>
  )
}
