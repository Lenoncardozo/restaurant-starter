/* The five candidates. Plain data, so server pages can read it too. */
export const PREVIEWS = [
  { id: "1", name: "Capa" },
  { id: "2", name: "Stories" },
  { id: "3", name: "Agora" },
  { id: "4", name: "Esteira" },
  { id: "5", name: "Giro" },
] as const

export type PreviewId = (typeof PREVIEWS)[number]["id"]
