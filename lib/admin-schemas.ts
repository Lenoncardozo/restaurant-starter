import { z } from "zod"
import { ALLERGENS, DIETARY_TAGS } from "./types"

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use o formato HH:MM")
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use uma cor hexadecimal, como #e8967a")
const text = (max: number) => z.string().trim().max(max)
const imageUrl = z
  .string()
  .trim()
  .max(2_000_000) // demo images are stored as data URLs in the browser
  .refine((v) => v.startsWith("/") || v.startsWith("https://") || v.startsWith("data:image/"), "Endereço de imagem inválido")

const day = z.object({ closed: z.boolean(), open: hhmm, close: hhmm })

const stats = z.array(z.object({ value: text(8).min(1), label: text(40).min(1) })).max(3)
const langs = <T extends z.ZodRawShape>(shape: T) => {
  const one = z.object(shape).partial()
  return z.object({ en: one.optional(), es: one.optional() })
}
const settingsText = langs({
  tagline: text(80),
  description: text(400),
  heroTitle: text(120),
  heroIntro: text(300),
  storyTitle: text(120),
  storyBody: text(2000),
  storyStats: stats,
  deliveryNote: text(240),
})
const dishText = langs({
  name: text(80),
  tagline: text(120),
  description: text(1000),
  imageAlt: text(200),
  ingredients: z.array(text(60).min(1)).max(20),
})
const categoryText = langs({ name: text(60), note: text(120) })

export const settingsSchema = z.object({
  name: text(60).min(1, "Informe o nome do restaurante"),
  tagline: text(80),
  description: text(400),
  logoUrl: imageUrl.nullable(),
  phone: text(32),
  email: z.union([z.literal(""), z.string().trim().email("Esse e-mail não parece correto").max(120)]),
  addressLine: text(120),
  city: text(60),
  postcode: text(20),
  mapUrl: z.union([z.literal(""), z.string().trim().url("Use o link completo, começando com https://").max(500)]),
  timezone: text(60).refine((tz) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: tz })
      return true
    } catch {
      return false
    }
  }, "Fuso horário desconhecido. Ex.: America/Sao_Paulo"),
  currency: z.string().regex(/^[A-Z]{3}$/, "Use o código de 3 letras da moeda. Ex.: BRL"),
  locale: text(20).min(2),
  hours: z.object({ mon: day, tue: day, wed: day, thu: day, fri: day, sat: day, sun: day }),
  orderingEnabled: z.boolean(),
  pickupEnabled: z.boolean(),
  deliveryEnabled: z.boolean(),
  deliveryFeeCents: z.number().int().min(0).max(100000),
  deliveryMinimumCents: z.number().int().min(0).max(1000000),
  prepMinutes: z.number().int().min(5).max(240),
  deliveryNote: text(240),
  heroTitle: text(120).min(1),
  heroIntro: text(300),
  storyTitle: text(120),
  storyBody: text(2000),
  instagramUrl: z.union([z.literal(""), z.string().trim().url().max(300)]),
  brandAccent: hex,
  storyStats: stats,
  translations: settingsText.optional(),
})

export const dishInputSchema = z.object({
  id: z.string().max(64).optional(),
  categoryId: z.string().max(64).nullable(),
  name: text(80).min(1, "Todo prato precisa de um nome"),
  tagline: text(120),
  description: text(1000),
  priceCents: z.number().int().min(0, "O preço não pode ser negativo").max(10000000),
  imageUrl: imageUrl.nullable(),
  imageAlt: text(200),
  ingredients: z.array(text(60).min(1)).max(20),
  allergens: z.array(z.enum(ALLERGENS)).max(14),
  dietary: z.array(z.enum(DIETARY_TAGS)).max(5),
  accent: hex,
  available: z.boolean(),
  featured: z.boolean(),
  inShowcase: z.boolean(),
  position: z.number().int().min(0).max(100000),
  translations: dishText.optional(),
})
export type DishInput = z.infer<typeof dishInputSchema>

export const categoryInputSchema = z.object({
  id: z.string().max(64).optional(),
  name: text(60).min(1, "Dê um nome à categoria"),
  note: text(120),
  position: z.number().int().min(0).max(100000),
  translations: categoryText.optional(),
})
export type CategoryInput = z.infer<typeof categoryInputSchema>
