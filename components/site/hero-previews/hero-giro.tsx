"use client"

import { ArrowLeft, ArrowRight, Plus } from "lucide-react"
import { DishImage } from "@/components/site/dish-image"
import { OpenStatus } from "@/components/site/open-status"
import { cn } from "@/lib/utils"
import { Fold, PauseButton, Progress, useHeroData, useRotator, useSwipe } from "./shared"
import styles from "./previews.module.css"

const STEP = 46 // degrees between two plates on the wheel

/** 5 · Giro: the menu as a turntable. Swipe, the wheel turns, take the plate on top. */
export function HeroGiro() {
  const { t, copy, settings, picks, add, openDish, fmt, orderLabel } = useHeroData()
  const { observe, ...r } = useRotator(picks.length)
  const manual = (move: () => void) => () => {
    r.setPaused(true)
    move()
  }
  const swipe = useSwipe(manual(r.next), manual(r.prev))
  const dish = picks[r.index]
  const n = picks.length
  const arrow = "grid size-11 shrink-0 place-items-center rounded-full bg-paper text-ink shadow-md ring-1 ring-ink/10"

  return (
    <Fold ref={observe}>
      <div className="px-5 pt-3 text-center">
        <OpenStatus className="justify-center" />
        <h1 className="mt-2 font-display text-[clamp(2.25rem,10vw,3.1rem)] leading-[0.97] font-[420] tracking-[-0.022em] text-balance text-ink">
          {settings.heroTitle}
        </h1>
      </div>

      {/* The wheel */}
      <div className="relative mt-3 min-h-0 flex-1 touch-pan-y select-none [container-type:size]" {...swipe}>
        <div className="absolute inset-x-0 top-0 h-full" style={{ "--plate": "min(70cqw, 92cqh)" } as React.CSSProperties}>
          {/* Coloured table under the plates */}
          <div
            aria-hidden
            className="absolute top-[calc(var(--plate)*0.34)] left-1/2 size-[190cqw] -translate-x-1/2 rounded-full motion-safe:transition-[background-color] motion-safe:duration-700"
            style={{ backgroundColor: dish?.accent }}
          />
          {picks.map((d, i) => {
            let off = (i - r.index + n) % n
            if (off > n / 2) off -= n
            const top = off === 0
            return (
              <button
                key={d.id}
                type="button"
                onClick={top ? () => openDish(d.id) : manual(() => r.go(i))}
                aria-label={top ? t.hero.view(d.name) : copy.show(d.name)}
                aria-hidden={Math.abs(off) > 1}
                tabIndex={Math.abs(off) > 1 ? -1 : undefined}
                className={cn(
                  "absolute top-1 left-[calc(50%-var(--plate)/2)] size-[var(--plate)] rounded-full motion-safe:transition-[transform,opacity] motion-safe:duration-700 motion-safe:ease-[cubic-bezier(0.3,0.8,0.25,1)]",
                  Math.abs(off) > 1 && "pointer-events-none opacity-0",
                )}
                // The pivot sits far below the plate, at the centre of the wheel.
                style={{ transformOrigin: "50% 135cqw", transform: `rotate(${off * STEP}deg) scale(${top ? 1 : 0.7})` }}
              >
                <DishImage src={d.imageUrl} alt={d.imageAlt} sizes="(max-width: 767px) 280px, 1px" priority={i === 0} />
              </button>
            )
          })}
        </div>
      </div>

      {/* The wheel turns behind this panel, so plates never run into the words. */}
      <div className="relative rounded-t-[28px] bg-bone px-4 pt-4 pb-5 shadow-[0_-12px_30px_-16px_rgb(40_24_10/0.35)]">
        {dish ? (
          <div className="flex items-center gap-3">
            <button type="button" onClick={manual(r.prev)} aria-label={copy.previous} className={arrow}>
              <ArrowLeft className="size-5" />
            </button>
            <div key={dish.id} className={cn("min-w-0 flex-1 text-center", styles.rise)}>
              <p className="truncate font-display text-xl leading-tight">{dish.name}</p>
              <p className="line-clamp-2 text-[0.8125rem] leading-snug text-balance text-ink/85">{dish.tagline}</p>
            </div>
            <button type="button" onClick={manual(r.next)} aria-label={copy.next} className={arrow}>
              <ArrowRight className="size-5" />
            </button>
          </div>
        ) : null}

        <div className="mx-auto mt-2 flex w-40 items-center gap-1 text-ink">
          {picks.map((d, i) => (
            <Progress
              key={d.id}
              state={i === r.index ? "active" : "todo"}
              running={r.running}
              onDone={r.next}
              seconds={4}
              className={cn("flex-1", i === r.index && (r.reduced || r.paused) && "bg-current")}
            />
          ))}
          <PauseButton paused={r.paused} onToggle={() => r.setPaused(!r.paused)} className="-my-2 -mr-3 ml-1" />
        </div>

        <div className="mt-3 flex gap-2">
          {dish && settings.orderingEnabled ? (
            <button
              type="button"
              onClick={() => {
                r.setPaused(true)
                add(dish)
              }}
              className="flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-ink text-base font-medium text-paper active:bg-ink/85"
            >
              <Plus className="size-4" />
              {copy.addThis} · <span className="tabular">{fmt(dish.priceCents)}</span>
            </button>
          ) : null}
          <a
            href="#menu"
            className={cn(
              "flex h-14 items-center justify-center rounded-full px-5 text-[0.9375rem] font-medium ring-1 ring-ink/25",
              !(dish && settings.orderingEnabled) && "flex-1 bg-ink text-paper",
            )}
          >
            {settings.orderingEnabled ? copy.menu : orderLabel}
          </a>
        </div>
      </div>
    </Fold>
  )
}
