import type { StorefrontData, Translations } from "@/lib/types"
import type { Locale } from "./locales"

/** The item with its translated texts applied. An empty translation keeps the Portuguese text. */
export function translate<T extends { translations?: Translations<object> }>(item: T, locale: Locale): T {
  if (locale === "pt") return item
  const text = item.translations?.[locale]
  if (!text) return item
  const filled = Object.entries(text).filter(([, v]) => (Array.isArray(v) || typeof v === "string") && v.length > 0)
  return { ...item, ...Object.fromEntries(filled) }
}

export function localize(data: StorefrontData, locale: Locale): StorefrontData {
  if (locale === "pt") return data
  return {
    settings: translate(data.settings, locale),
    categories: data.categories.map((c) => translate(c, locale)),
    dishes: data.dishes.map((d) => translate(d, locale)),
  }
}
