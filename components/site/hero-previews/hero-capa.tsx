"use client"

import { ArrowUpRight } from "lucide-react"
import { DishImage } from "@/components/site/dish-image"
import { OpenStatus } from "@/components/site/open-status"
import { cn } from "@/lib/utils"
import { Fold, PauseButton, Progress, useHeroData, useRotator, useSwipe } from "./shared"

/** 1 · Capa: one big plate, the page takes its colour, one headline, one button. */
export function HeroCapa() {
  const { t, copy, settings, picks, openDish, fmt, orderLabel } = useHeroData()
  const { observe, ...r } = useRotator(picks.length)
  const swipe = useSwipe(r.next, r.prev)
  const dish = picks[r.index]

  return (
    <Fold ref={observe}>
      <div
        aria-hidden
        className="absolute inset-0 motion-safe:transition-[background-color] motion-safe:duration-1000"
        style={{ backgroundColor: dish ? `color-mix(in oklab, ${dish.accent} 42%, var(--bone))` : undefined }}
      />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-bone via-bone/85 to-transparent" />

      {/* Stage */}
      <div className="relative min-h-0 flex-1 touch-pan-y [container-type:size]" {...swipe}>
        {picks.map((d, i) => {
          const off = ((i - r.index + picks.length + 1) % picks.length) - 1 // -1 leaving, 0 on stage, 1+ waiting
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => openDish(d.id)}
              aria-label={t.hero.view(`${d.name}, ${fmt(d.priceCents)}`)}
              inert={off !== 0}
              className={cn(
                "absolute top-1/2 left-1/2 w-[min(100cqw,100cqh)] rounded-full p-3 motion-safe:transition-[opacity,transform] motion-safe:duration-[900ms] motion-safe:ease-[cubic-bezier(0.2,0.7,0.2,1)]",
                off === 0 ? "opacity-100" : "pointer-events-none opacity-0",
              )}
              style={{
                transform: `translate(${off === 0 ? "-44%" : off < 0 ? "-130%" : "40%"}, -50%) rotate(${off === 0 ? 0 : off < 0 ? -70 : 70}deg)`,
              }}
            >
              <DishImage src={d.imageUrl} alt={d.imageAlt} sizes="92vw" priority={i === 0} />
            </button>
          )
        })}
      </div>

      {/* Words */}
      <div className="relative px-5 pb-5">
        {dish ? (
          <div className="flex items-center gap-3">
            <p className="flex min-w-0 flex-1 items-baseline gap-2 text-[0.8125rem] text-ink">
              <span className="truncate font-semibold">{dish.name}</span>
              <span className="tabular shrink-0 text-ink-soft">{fmt(dish.priceCents)}</span>
            </p>
            <div className="flex items-center gap-1 text-ink">
              {picks.map((d, i) => (
                <button key={d.id} type="button" onClick={() => r.go(i)} aria-label={copy.show(d.name)} className="grid h-9 w-5 place-items-center">
                  <Progress
                    state={i === r.index ? "active" : "todo"}
                    running={r.running}
                    onDone={r.next}
                    className={cn("w-full", i === r.index && r.reduced && "bg-current")}
                  />
                </button>
              ))}
              <PauseButton paused={r.paused} onToggle={() => r.setPaused(!r.paused)} className="-mr-2" />
            </div>
          </div>
        ) : null}

        <h1 className="mt-2 font-display text-[clamp(2.5rem,11.4vw,3.4rem)] leading-[0.95] font-[420] tracking-[-0.025em] text-balance text-ink">
          {settings.heroTitle}
        </h1>

        <a
          href="#menu"
          className="mt-5 flex h-14 items-center justify-center gap-2 rounded-full bg-ink text-base font-medium text-paper active:bg-ink/85"
        >
          {orderLabel}
          <ArrowUpRight className="size-4" />
        </a>
        <div className="mt-3 flex items-center justify-between gap-3">
          <OpenStatus />
          <a href="#plates" className="shrink-0 py-1 text-[0.8125rem] font-medium text-ink underline underline-offset-4">
            {copy.seeDishes}
          </a>
        </div>
      </div>
    </Fold>
  )
}
