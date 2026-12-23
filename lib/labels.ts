import type { Allergen, DietaryTag } from "./types"

export const DIETARY_LABELS: Record<DietaryTag, { label: string; short: string }> = {
  vegetarian: { label: "Vegetariano", short: "V" },
  vegan: { label: "Vegano", short: "VG" },
  "gluten-free": { label: "Sem glúten", short: "SG" },
  "dairy-free": { label: "Sem lactose", short: "SL" },
  spicy: { label: "Picante", short: "Pic" },
}

export const ALLERGEN_LABELS: Record<Allergen, string> = {
  gluten: "Glúten",
  crustaceans: "Crustáceos",
  eggs: "Ovos",
  fish: "Peixe",
  peanuts: "Amendoim",
  soy: "Soja",
  milk: "Leite",
  nuts: "Castanhas e nozes",
  celery: "Aipo",
  mustard: "Mostarda",
  sesame: "Gergelim",
  sulphites: "Sulfitos",
  lupin: "Tremoço",
  molluscs: "Moluscos",
}
