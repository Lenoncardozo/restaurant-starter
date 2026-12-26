"use client"

import Link from "next/link"
import { useState, useSyncExternalStore, type ComponentType, type CSSProperties } from "react"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"
import { HeroAgora } from "./hero-agora"
import { HeroCapa } from "./hero-capa"
import { HeroEsteira } from "./hero-esteira"
import { HeroGiro } from "./hero-giro"
import { HeroStories } from "./hero-stories"
import { PREVIEWS, type PreviewId } from "./list"

const HEROES: Record<PreviewId, ComponentType> = {
  "1": HeroCapa,
  "2": HeroStories,
  "3": HeroAgora,
  "4": HeroEsteira,
  "5": HeroGiro,
}

const noop = () => () => {}
/** `?limpo=1` hides the selector, to see the version exactly as a visitor would. */
const useClean = () =>
  useSyncExternalStore(
    noop,
    () => new URLSearchParams(window.location.search).has("limpo"),
    () => true,
  )

/** One preview, phones only, with a small selector to hop between versions. */
export function HeroPreview({ id }: { id: PreviewId }) {
  const Hero = HEROES[id]
  const clean = useClean()
  const [closed, setClosed] = useState(false)
  const bar = !clean && !closed

  return (
    <div className="md:hidden" style={{ "--previa-bar": bar ? "3.25rem" : "0px" } as CSSProperties}>
      <Hero />
      {bar ? (
        <nav
          aria-label="Versões da Hero"
          className="fixed bottom-2 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full bg-paper p-1 text-sm font-medium whitespace-nowrap text-ink shadow-lg ring-1 ring-ink/15"
        >
          {PREVIEWS.map((p) => (
            <Link
              key={p.id}
              href={`/previa/${p.id}`}
              aria-current={p.id === id ? "page" : undefined}
              className={cn("grid h-8 min-w-8 place-items-center rounded-full px-2", p.id === id && "bg-ink text-paper")}
            >
              {p.id === id ? `${p.id} ${p.name}` : p.id}
            </Link>
          ))}
          <Link href="/" className="grid h-8 place-items-center rounded-full px-2 text-ink-soft">
            Atual
          </Link>
          <button type="button" onClick={() => setClosed(true)} aria-label="Esconder o seletor" className="grid size-8 place-items-center">
            <X className="size-4" />
          </button>
        </nav>
      ) : null}
    </div>
  )
}
