import { describe, expect, it } from "vitest"
import { localize } from "@/lib/i18n/content"
import { parsePriceToCents } from "@/lib/money"
import { seedStorefront } from "@/lib/seed"

describe("translations", () => {
  it("applies English and Spanish menu texts, keeping prices", () => {
    const en = localize(seedStorefront, "en")
    const es = localize(seedStorefront, "es")
    expect(en.dishes[0].name).toBe("Ember ribeye")
    expect(es.dishes[0].name).toBe("Ojo de bife a la brasa")
    expect(en.dishes[0].priceCents).toBe(seedStorefront.dishes[0].priceCents)
  })
  it("has every sample text translated", () => {
    for (const item of [seedStorefront.settings, ...seedStorefront.categories, ...seedStorefront.dishes]) {
      expect(item.translations?.en).toBeDefined()
      expect(item.translations?.es).toBeDefined()
    }
  })
  it("falls back to Portuguese when a translation is empty", () => {
    const dish = { ...seedStorefront.dishes[0], translations: { en: { name: "", tagline: "Only this" } } }
    const [out] = localize({ ...seedStorefront, dishes: [dish] }, "en").dishes
    expect(out.name).toBe(dish.name)
    expect(out.tagline).toBe("Only this")
  })
  it("reads Brazilian price typing", () => {
    expect(parsePriceToCents("45,90")).toBe(4590)
    expect(parsePriceToCents("1.250,00")).toBe(125000)
    expect(parsePriceToCents("R$ 9")).toBe(900)
  })
})
