export const LOCALES = ["pt", "en", "es"] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = "pt"

/** The value for <html lang>. */
export const LANG_TAGS: Record<Locale, string> = { pt: "pt-BR", en: "en-US", es: "es-ES" }

export const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale)
