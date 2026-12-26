"use client"

import { useState } from "react"
import { ArrowUpRight, Pause, Play } from "lucide-react"
import { useDishDialog } from "@/components/providers/dish-dialog-provider"
import { useLocale } from "@/components/providers/locale-provider"
import { useStore } from "@/components/providers/store-provider"
import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/hooks/use-media-query"
import { formatPrice } from "@/lib/money"
import type { Dish } from "@/lib/types"
import { cn } from "@/lib/utils"
import { DishImage } from "./dish-image"
import { OpenStatus } from "./open-status"
import styles from "./hero-mobile.module.css"

/* A belt needs enough plates to cover the screen, and no more than a phone should download. */
const MIN_PLATES = 4
const MAX_PLATES = 8

/**
 * The first screen on phones (below 768px): the headline on dark green and two
 * belts of plates passing by. Larger screens get the Hero in hero.tsx.
 */
export function HeroMobile() {
  const { t } = useLocale()
  const { settings, dishes } = useStore()
  const { openDish } = useDishDialog()
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY)
  const [paused, setPaused] = useState(false)

  const photos = dishes.filter((d) => d.available && d.imageUrl)
  // Two different rows when the menu allows it; otherwise the same plates in both directions.
  const rank = (d: Dish) => (d.featured ? 0 : d.inShowcase ? 1 : 2)
  const picks = [...photos].sort((a, b) => rank(a) - rank(b)).slice(0, 5)
  const split = photos.length >= MIN_PLATES * 2
  const top = (split ? photos.filter((_, i) => i % 2 === 0) : picks).slice(0, MAX_PLATES)
  const bottom = (split ? photos.filter((_, i) => i % 2 === 1) : [...picks].reverse()).slice(0, MAX_PLATES)

  const fulfillment = [settings.pickupEnabled && t.hero.pickup, settings.deliveryEnabled && t.hero.delivery].filter(Boolean)

  const belt = (row: Dish[], motion: string, secondsPerPlate: number) => {
    if (!row.length) return null
    const plates = Array.from({ length: Math.ceil(MIN_PLATES / row.length) }, () => row).flat()
    return (
      <div className="flex max-h-[11.5rem] min-h-0 flex-1 flex-col">
        <div className={cn("no-scrollbar min-h-0 flex-1", styles.row)}>
          <div
            className={cn("flex h-full w-max", motion)}
            style={{
              // The same pace however many plates the menu has.
              animationDuration: `${plates.length * secondsPerPlate}s`,
              animationPlayState: paused ? "paused" : "running",
            }}
          >
            {/* Two copies make the loop seamless; anything repeated is decoration. */}
            {[0, 1].map((half) => (
              <ul key={half} aria-hidden={half === 1} className={cn("flex h-full", half === 1 && "motion-reduce:hidden")}>
                {plates.map((d, i) => {
                  const repeated = half === 1 || i >= row.length
                  return (
                    <li
                      key={`${d.id}-${i}`}
                      aria-hidden={repeated}
                      className={cn("h-full px-1.5", i >= row.length && "motion-reduce:hidden")}
                    >
                      <button
                        type="button"
                        tabIndex={repeated ? -1 : undefined}
                        onClick={() => {
                          setPaused(true)
                          openDish(d.id)
                        }}
                        aria-label={t.hero.view(`${d.name}, ${formatPrice(d.priceCents, settings.currency, settings.locale)}`)}
                        className="block aspect-square h-full rounded-full"
                      >
                        {/* Eager, so no empty plate slides in. On larger screens "1px" keeps the download tiny. */}
                        <DishImage src={d.imageUrl} alt={d.imageAlt} sizes="(max-width: 767px) 190px, 1px" eager priority={i < 2} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <section className="relative mt-16 flex h-[calc(100svh-4rem)] min-h-[31rem] flex-col overflow-hidden bg-moss text-moss-ink md:hidden">
      <div className="px-5 pt-4 text-center">
        <p className="eyebrow text-moss-ink/70">{[settings.tagline, settings.city].filter(Boolean).join(" · ")}</p>
        <h1 className="mx-auto mt-3 font-display text-[clamp(2.4rem,10.8vw,3.3rem)] leading-[0.96] font-[380] tracking-[-0.025em] text-balance text-paper">
          {settings.heroTitle}
        </h1>
      </div>

      <div className="relative mt-4 flex min-h-0 flex-1 flex-col justify-center gap-3 py-1">
        {belt(top, styles.left, 5.7)}
        {belt(bottom, styles.right, 6.7)}
      </div>

      <div className="px-5 pt-3 pb-5">
        <div className="flex gap-2">
          <a
            href="#menu"
            className="flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-paper text-base font-medium text-ink"
          >
            {settings.orderingEnabled ? t.hero.startOrder : t.hero.seeMenu}
            <ArrowUpRight className="size-4" />
          </a>
          {!reduced && photos.length ? (
            <button
              type="button"
              onClick={() => setPaused(!paused)}
              aria-label={paused ? t.hero.play : t.hero.pause}
              className="grid size-14 shrink-0 place-items-center rounded-full ring-1 ring-moss-ink/30"
            >
              {paused ? <Play className="size-3.5 fill-current" /> : <Pause className="size-3.5 fill-current" />}
            </button>
          ) : null}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 text-[0.8125rem]">
          <OpenStatus tone="dark" />
          <span className="text-moss-ink/70">
            {settings.orderingEnabled && fulfillment.length ? fulfillment.join(t.hero.and) : t.hero.paused}
          </span>
        </div>
      </div>
    </section>
  )
}
