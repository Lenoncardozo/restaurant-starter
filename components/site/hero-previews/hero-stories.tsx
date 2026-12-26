"use client"

import Image from "next/image"
import { ArrowUpRight, Plus } from "lucide-react"
import { OpenStatus } from "@/components/site/open-status"
import { cn } from "@/lib/utils"
import { Fold, PauseButton, Progress, useHeroData, useRotator } from "./shared"
import styles from "./previews.module.css"

/** 2 · Stories: full-bleed photos, tap to move on, the way people already read WhatsApp and Instagram. */
export function HeroStories() {
  const { t, copy, settings, picks, openDish, add, fmt, orderLabel } = useHeroData()
  // The first story opens on the lead plate with the headline; the others are one plate each.
  const slides = picks.length ? picks : [null]
  const { observe, ...r } = useRotator(slides.length)
  const dish = r.index > 0 ? slides[r.index] : null

  return (
    <Fold ref={observe} className="px-2 pb-2">
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[28px] bg-ink text-paper">
        {/* Photos */}
        {slides.map((d, i) => (
          <div
            key={d?.id ?? "house"}
            aria-hidden={i !== r.index}
            className={cn(
              "absolute inset-x-0 top-0 h-[72%] overflow-hidden motion-safe:transition-opacity motion-safe:duration-500",
              i === r.index ? "opacity-100" : "opacity-0",
            )}
          >
            <div key={i === r.index ? "on" : "off"} className={cn("absolute inset-0", i === r.index && styles.zoom)}>
              <Image
                src={d?.imageUrl ?? "/images/story/counter.webp"}
                alt={d ? d.imageAlt : t.story.counterAlt}
                fill
                sizes="(max-width: 767px) 200vw, 1px"
                loading={i === 0 ? "eager" : undefined}
                unoptimized={d?.imageUrl?.startsWith("data:")}
                className="object-cover"
              />
            </div>
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink from-2% via-ink/15 to-ink/35" />
          </div>
        ))}

        {/* Tap zones: left goes back, the rest goes forward. */}
        <button type="button" onClick={r.prev} aria-label={copy.previous} className="absolute inset-y-0 left-0 w-1/3" />
        <button type="button" onClick={r.next} aria-label={copy.next} className="absolute inset-y-0 right-0 w-2/3" />

        {/* Progress */}
        <div className="pointer-events-none absolute inset-x-4 top-3 flex gap-1.5">
          {slides.map((_, i) => (
            <Progress
              key={i}
              state={i < r.index ? "done" : i === r.index ? "active" : "todo"}
              running={r.running}
              onDone={r.next}
              className={cn("flex-1", i === r.index && r.reduced && "bg-current")}
            />
          ))}
        </div>
        <div className="absolute inset-x-4 top-6 flex items-center justify-between gap-3">
          <OpenStatus tone="dark" className="pointer-events-none rounded-full bg-ink/45 px-3 py-1.5 backdrop-blur" />
          <PauseButton paused={r.paused} onToggle={() => r.setPaused(!r.paused)} className="bg-ink/45 backdrop-blur" />
        </div>

        {/* Caption */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5">
          <div key={r.index} className={styles.rise}>
            <p className="eyebrow text-paper/75">
              {dish ? t.hero.chefsPick : [settings.tagline, settings.city].filter(Boolean).join(" · ")}
            </p>
            {/* The page heading stays in the document while the plates play. */}
            <h1
              className={cn(
                "mt-3 font-display text-[clamp(2.6rem,11.6vw,3.6rem)] leading-[0.95] font-[420] tracking-[-0.025em] text-balance",
                dish && "sr-only",
              )}
            >
              {settings.heroTitle}
            </h1>
            {dish ? (
              <>
                <p className="mt-2 font-display text-[clamp(2.3rem,10vw,3rem)] leading-[0.98] text-balance">{dish.name}</p>
                <p className="mt-3 text-[0.9375rem] leading-snug text-paper/80">{dish.tagline}</p>
              </>
            ) : null}
          </div>

          <div className="pointer-events-auto mt-5 flex gap-2">
            {dish && settings.orderingEnabled ? (
              <>
                <button
                  type="button"
                  onClick={() => add(dish)}
                  className="flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-paper px-5 text-base font-medium text-ink"
                >
                  <Plus className="size-4" />
                  {copy.add} · <span className="tabular">{fmt(dish.priceCents)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    r.setPaused(true)
                    openDish(dish.id)
                  }}
                  className="h-14 rounded-full px-5 text-[0.9375rem] font-medium ring-1 ring-paper/40"
                >
                  {copy.details}
                </button>
              </>
            ) : (
              <a href="#menu" className="flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-paper text-base font-medium text-ink">
                {orderLabel}
                <ArrowUpRight className="size-4" />
              </a>
            )}
          </div>
        </div>
      </div>
    </Fold>
  )
}
