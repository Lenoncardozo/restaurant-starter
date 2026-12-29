"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react"
import { DEFAULT_LOCALE, isLocale, LANG_TAGS, type Locale } from "@/lib/i18n/locales"
import { MESSAGES, type Messages } from "@/lib/i18n/messages"

type Ctx = { locale: Locale; t: Messages; setLocale: (locale: Locale) => void }
const LocaleContext = createContext<Ctx | null>(null)

const KEY = "sorrel:locale"
const EVENT = "sorrel:locale"
/** Used when the browser blocks storage: the choice then lasts until the tab closes. */
let memory: Locale = DEFAULT_LOCALE

function read(): Locale {
  try {
    const saved = localStorage.getItem(KEY)
    if (isLocale(saved)) return saved
  } catch {}
  return memory
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb)
  window.addEventListener("storage", cb)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener("storage", cb)
  }
}

/** The visitor's chosen language. The server always renders Portuguese. */
export function LocaleProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(subscribe, read, () => DEFAULT_LOCALE)
  const setLocale = useCallback((next: Locale) => {
    memory = next
    try {
      localStorage.setItem(KEY, next)
    } catch {}
    window.dispatchEvent(new Event(EVENT))
  }, [])

  // A link can open the site in one language: /?lang=es. The visitor can still switch with the flags.
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("lang")
    if (isLocale(asked)) setLocale(asked)
  }, [setLocale])

  useEffect(() => {
    document.documentElement.lang = LANG_TAGS[locale]
  }, [locale])

  const value = useMemo(() => ({ locale, t: MESSAGES[locale], setLocale }), [locale, setLocale])
  return <LocaleContext value={value}>{children}</LocaleContext>
}

export function useLocale() {
  const ctx = useContext(LocaleContext)
  if (!ctx) throw new Error("useLocale must be used inside <LocaleProvider>")
  return ctx
}
