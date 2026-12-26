import type { Locale } from "@/lib/i18n/locales"

/* Words only the mobile Hero previews use. The chosen version moves its words to lib/i18n/messages.ts. */

export type Period = "morning" | "lunch" | "afternoon" | "evening"

const pt = {
  seeDishes: "Ver os pratos",
  menu: "Cardápio",
  add: "Adicionar",
  addThis: "Quero este",
  details: "Detalhes",
  pause: "Pausar",
  play: "Continuar",
  next: "Próximo",
  previous: "Anterior",
  show: (name: string) => `Mostrar ${name}`,
  now: "Sugestão para agora",
  periodPick: "Escolha o momento do dia",
  periods: { morning: "Manhã", lunch: "Almoço", afternoon: "Tarde", evening: "Noite" } as Record<Period, string>,
  greetings: {
    morning: "Bom dia. O que vai no café?",
    lunch: "Hora do almoço. Já escolheu?",
    afternoon: "Boa tarde. Bateu uma fome?",
    evening: "Boa noite. O que vai no jantar?",
  } as Record<Period, string>,
  closedGreeting: "Estamos fechados. O cardápio não.",
  closesIn: (h: number, m: number) => `Aberto · fecha em ${h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`}`,
  readyIn: (min: number) => `pronto em ~${min} min`,
}

export type PreviewCopy = typeof pt

const en: PreviewCopy = {
  seeDishes: "See the plates",
  menu: "Menu",
  add: "Add",
  addThis: "I'll have this",
  details: "Details",
  pause: "Pause",
  play: "Play",
  next: "Next",
  previous: "Previous",
  show: (name) => `Show ${name}`,
  now: "Right for right now",
  periodPick: "Pick a time of day",
  periods: { morning: "Morning", lunch: "Lunch", afternoon: "Afternoon", evening: "Evening" },
  greetings: {
    morning: "Good morning. Breakfast?",
    lunch: "Lunchtime. Picked yet?",
    afternoon: "Good afternoon. Peckish?",
    evening: "Good evening. What's for dinner?",
  },
  closedGreeting: "We're closed. The menu isn't.",
  closesIn: (h, m) => `Open · closes in ${h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`}`,
  readyIn: (min) => `ready in ~${min} min`,
}

const es: PreviewCopy = {
  seeDishes: "Ver los platos",
  menu: "Carta",
  add: "Añadir",
  addThis: "Quiero este",
  details: "Detalles",
  pause: "Pausar",
  play: "Seguir",
  next: "Siguiente",
  previous: "Anterior",
  show: (name) => `Mostrar ${name}`,
  now: "Sugerencia para ahora",
  periodPick: "Elige el momento del día",
  periods: { morning: "Mañana", lunch: "Comida", afternoon: "Tarde", evening: "Noche" },
  greetings: {
    morning: "Buenos días. ¿Qué desayunas?",
    lunch: "Hora de comer. ¿Ya elegiste?",
    afternoon: "Buenas tardes. ¿Un antojo?",
    evening: "Buenas noches. ¿Qué cenamos?",
  },
  closedGreeting: "Estamos cerrados. La carta no.",
  closesIn: (h, m) => `Abierto · cierra en ${h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`}`,
  readyIn: (min) => `listo en ~${min} min`,
}

export const PREVIEW_COPY: Record<Locale, PreviewCopy> = { pt, en, es }
