"use client"

import { useState } from "react"
import { ArrowUpRight } from "lucide-react"
import { DishImage } from "@/components/site/dish-image"
import { OpenStatus } from "@/components/site/open-status"
import type { Dish } from "@/lib/types"
import { cn } from "@/lib/utils"
import { Fold, PauseButton, useHeroData } from "./shared"
import styles from "./previews.module.css"

/** 4 · Esteira: the headline on dark green and two belts of plates passing by. */
export function HeroEsteira() {
  const { t, settings, available, picks, openDish, fmt, orderLabel, fulfillment } = useHeroData()
  const [paused, setPaused] = useState(false)

  const photos = available.filter((d) => d.imageUrl)
  // Two different rows when the menu allows it.
  const top = photos.length >= 8 ? photos.filter((_, i) => i % 2 === 0) : picks
  const bottom = photos.length >= 8 ? photos.filter((_, i) => i % 2 === 1) : [...picks].reverse()

  const belt = (dishes: Dish[], motion: string) => (
    <div className={cn("no-scrollbar min-h-0 flex-1", styles.marqueeRow)}>
      <div className={cn("flex h-full w-max", motion)} style={{ animationPlayState: paused ? "paused" : "running" }}>
        {/* Two copies make the loop seamless; the second one is decoration. */}
        {[0, 1].map((copyIndex) => (
          <ul key={copyIndex} aria-hidden={copyIndex === 1} className={cn("flex h-full", copyIndex === 1 && "motion-reduce:hidden")}>
            {dishes.map((d) => (
              <li key={d.id} className="h-full px-1.5">
                <button
                  type="button"
                  tabIndex={copyIndex === 1 ? -1 : undefined}
                  onClick={() => {
                    setPaused(true)
                    openDish(d.id)
                  }}
                  aria-label={t.hero.view(`${d.name}, ${fmt(d.priceCents)}`)}
                  className="block aspect-square h-full rounded-full"
                >
                  <DishImage src={d.imageUrl} alt={d.imageAlt} sizes="(max-width: 767px) 220px, 1px" priority />
                </button>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  )

  return (
    <Fold className="bg-moss text-moss-ink">
      <div className="px-5 pt-4 text-center">
        <p className="eyebrow text-moss-ink/70">{[settings.tagline, settings.city].filter(Boolean).join(" · ")}</p>
        <h1 className="mx-auto mt-3 font-display text-[clamp(2.4rem,10.8vw,3.3rem)] leading-[0.96] font-[380] tracking-[-0.025em] text-balance text-paper">
          {settings.heroTitle}
        </h1>
      </div>

      <div className="relative mt-4 flex min-h-0 flex-1 flex-col justify-center gap-3 py-1">
        <div className="flex max-h-[11.5rem] min-h-0 flex-1 flex-col">{belt(top, styles.marqueeLeft)}</div>
        <div className="flex max-h-[11.5rem] min-h-0 flex-1 flex-col">{belt(bottom, styles.marqueeRight)}</div>
      </div>

      <div className="px-5 pt-3 pb-5">
        <div className="flex gap-2">
          <a
            href="#menu"
            className="flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-paper text-base font-medium text-ink"
          >
            {orderLabel}
            <ArrowUpRight className="size-4" />
          </a>
          <PauseButton paused={paused} onToggle={() => setPaused(!paused)} className="size-14 ring-1 ring-moss-ink/30" />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 text-[0.8125rem]">
          <OpenStatus tone="dark" />
          <span className="text-moss-ink/70">{fulfillment}</span>
        </div>
      </div>
    </Fold>
  )
}
