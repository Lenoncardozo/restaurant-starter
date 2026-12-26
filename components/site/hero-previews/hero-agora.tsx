"use client"

import Image from "next/image"
import { useEffect, useState } from "react"
import { ArrowUpRight, Plus } from "lucide-react"
import { useStore } from "@/components/providers/store-provider"
import { localClock, openStatus } from "@/lib/hours"
import type { Dish } from "@/lib/types"
import { cn } from "@/lib/utils"
import type { Period } from "./copy"
import { Fold, useHeroData } from "./shared"
import styles from "./previews.module.css"

const PERIODS: Period[] = ["morning", "lunch", "afternoon", "evening"]

/** Which menu section suits each moment, by its name in any of the three languages. */
const SECTION: Record<Period, RegExp> = {
  morning: /manh|café|morning|breakfast|mañana|desayun/i,
  lunch: /almo|lunch|entrada|petisc|frio|fr[ií]o|raw|small|raci/i,
  afternoon: /doce|sobremesa|sweet|dessert|postre|lanche|tarde/i,
  evening: /bras|fogo|fire|jantar|dinner|cena|principa|main/i,
}

const periodAt = (minutes: number): Period =>
  minutes < 11 * 60 ? "morning" : minutes < 15 * 60 ? "lunch" : minutes < 18 * 60 ? "afternoon" : "evening"

/** The visitor's moment in the restaurant's own clock. `?hora=9` previews another hour. */
function useNow(timezone: string) {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    const read = () => {
      const real = new Date()
      const hour = Number(new URLSearchParams(window.location.search).get("hora") ?? NaN)
      setNow(
        hour >= 0 && hour < 24
          ? new Date(real.getTime() + (hour * 60 - localClock(real, timezone).minutes) * 60_000)
          : real,
      )
    }
    read()
    const timer = setInterval(read, 60_000)
    return () => clearInterval(timer)
  }, [timezone])
  return now
}

/** 3 · Agora: the first screen knows the time, says if it is open and suggests one plate. */
export function HeroAgora() {
  const { t, copy, settings, picks, available, add, openDish, fmt, orderLabel, fulfillment } = useHeroData()
  const { categories } = useStore()
  const now = useNow(settings.timezone)
  const [chosen, setChosen] = useState<Period | null>(null)

  const clock = now ? localClock(now, settings.timezone) : null
  const current = clock ? periodAt(clock.minutes) : null
  const period = chosen ?? current ?? "lunch"
  const status = now ? openStatus(settings.hours, now, settings.timezone) : null

  const suggest = (p: Period): Dish | undefined => {
    const sections = categories.filter((c) => SECTION[p].test(c.name)).map((c) => c.id)
    const inSection = available.filter((d) => d.imageUrl && d.categoryId && sections.includes(d.categoryId))
    return inSection.find((d) => d.featured) ?? inSection[0] ?? picks[PERIODS.indexOf(p) % Math.max(1, picks.length)]
  }
  const dish = suggest(period)

  let statusText = " "
  if (status && clock) {
    if (status.open) {
      const [h, m] = status.closesAt.split(":").map(Number)
      const left = (h * 60 + m - clock.minutes + 1440) % 1440
      statusText = copy.closesIn(Math.floor(left / 60), left % 60)
    } else if (status.opensAt && status.opensDay) {
      statusText =
        status.opensDay === clock.day ? t.status.opensAt(status.opensAt) : t.status.opensDay(status.opensDay, status.opensAt)
    } else statusText = t.status.closed
  }
  const closed = status ? !status.open : false
  const heading = !current ? settings.heroTitle : closed && !chosen ? copy.closedGreeting : copy.greetings[period]

  return (
    <Fold className="px-5 pt-2 pb-5">
      <p className="flex min-h-6 items-center gap-2 text-[0.8125rem] font-medium text-ink">
        <span
          aria-hidden
          className={cn(
            "size-2 shrink-0 rounded-full",
            !status ? "bg-ink/20" : status.open ? "bg-[#3f8f4e] shadow-[0_0_0_3px_rgb(63_143_78/0.18)]" : "bg-brand",
          )}
        />
        <span className="tabular">{statusText}</span>
      </p>
      <h1
        key={heading}
        className={cn(
          "mt-2 font-display text-[clamp(2.1rem,9.4vw,2.9rem)] leading-[0.98] font-[420] tracking-[-0.022em] text-balance text-ink",
          styles.rise,
        )}
      >
        {heading}
      </h1>

      <div role="group" aria-label={copy.periodPick} className="mt-4 grid grid-cols-4 gap-1 rounded-full bg-ink/6 p-1">
        {PERIODS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setChosen(p)}
            aria-pressed={p === period}
            className={cn(
              "relative h-9 rounded-full text-[0.8125rem] font-medium motion-safe:transition-colors",
              p === period ? "bg-paper text-ink shadow-sm" : "text-ink-soft",
            )}
          >
            {copy.periods[p]}
            {p === current ? <span aria-hidden className="absolute top-1.5 right-1.5 size-1 rounded-full bg-brand" /> : null}
          </button>
        ))}
      </div>

      {dish ? (
        <div key={dish.id} className={cn("relative mt-3 min-h-0 flex-1 overflow-hidden rounded-[28px] bg-ink", styles.rise)}>
          <button type="button" onClick={() => openDish(dish.id)} aria-label={t.hero.view(dish.name)} className="absolute inset-0">
            <Image
              src={dish.imageUrl!}
              alt={dish.imageAlt}
              fill
              sizes="(max-width: 767px) 100vw, 1px"
              loading="eager"
              unoptimized={dish.imageUrl!.startsWith("data:")}
              className="object-cover"
            />
          </button>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-ink/90 to-transparent" />
          <span className="eyebrow pointer-events-none absolute top-3 left-3 rounded-full bg-paper/95 px-3 py-1.5 text-ink">
            {copy.now}
          </span>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end gap-3 p-4 text-paper">
            <div className="min-w-0 flex-1">
              <p className="font-display text-2xl leading-tight">{dish.name}</p>
              <p className="tabular mt-0.5 text-sm text-paper/85">{fmt(dish.priceCents)}</p>
            </div>
            {settings.orderingEnabled ? (
              <button
                type="button"
                onClick={() => add(dish)}
                aria-label={t.menu.add(dish.name)}
                className="pointer-events-auto grid size-14 shrink-0 place-items-center rounded-full bg-paper text-ink shadow-lg"
              >
                <Plus className="size-6" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <a
        href="#menu"
        className="mt-3 flex h-14 shrink-0 items-center justify-center gap-2 rounded-full bg-ink text-base font-medium text-paper active:bg-ink/85"
      >
        {closed ? t.hero.seeMenu : orderLabel}
        <ArrowUpRight className="size-4" />
      </a>
      <p className="mt-2.5 text-center text-xs text-ink-soft">
        {fulfillment}
        {settings.orderingEnabled ? ` · ${copy.readyIn(settings.prepMinutes)}` : ""}
      </p>
    </Fold>
  )
}
