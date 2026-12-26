"use client"

import { useEffect, useMemo, useState, type ReactNode } from "react"
import { Pause, Play } from "lucide-react"
import { useCart } from "@/components/providers/cart-provider"
import { useDishDialog } from "@/components/providers/dish-dialog-provider"
import { useLocale } from "@/components/providers/locale-provider"
import { useStore } from "@/components/providers/store-provider"
import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/hooks/use-media-query"
import { formatPrice } from "@/lib/money"
import { cn } from "@/lib/utils"
import { PREVIEW_COPY } from "./copy"
import styles from "./previews.module.css"

/** Menu, words and actions every preview needs. */
export function useHeroData() {
  const { t, locale } = useLocale()
  const { settings, dishes } = useStore()
  const { openDish } = useDishDialog()
  const { add } = useCart()

  const available = useMemo(() => dishes.filter((d) => d.available), [dishes])
  // Featured first, then showcase, then anything with a photo.
  const picks = useMemo(() => {
    const photos = available.filter((d) => d.imageUrl)
    const rank = (d: (typeof photos)[number]) => (d.featured ? 0 : d.inShowcase ? 1 : 2)
    return [...photos].sort((a, b) => rank(a) - rank(b)).slice(0, 5)
  }, [available])

  const fulfillment = [settings.pickupEnabled && t.hero.pickup, settings.deliveryEnabled && t.hero.delivery].filter(Boolean)

  return {
    t,
    locale,
    copy: PREVIEW_COPY[locale],
    settings,
    available,
    picks,
    add,
    openDish,
    fmt: (cents: number) => formatPrice(cents, settings.currency, settings.locale),
    orderLabel: settings.orderingEnabled ? t.hero.startOrder : t.hero.seeMenu,
    fulfillment: settings.orderingEnabled && fulfillment.length ? fulfillment.join(t.hero.and) : t.hero.paused,
  }
}

/**
 * Which dish is on stage. Autoplay is driven by a CSS animation (see Progress):
 * when its bar fills, `next` runs. So nothing auto-advances under reduced motion,
 * and pausing the animation pauses the rotation.
 */
export function useRotator(count: number) {
  const reduced = useMediaQuery(REDUCED_MOTION_QUERY)
  const [raw, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [node, setNode] = useState<HTMLElement | null>(null)
  const [inView, setInView] = useState(true)

  useEffect(() => {
    if (!node) return
    const io = new IntersectionObserver(([e]) => setInView(e.intersectionRatio > 0.35), { threshold: [0, 0.35, 1] })
    io.observe(node)
    return () => io.disconnect()
  }, [node])

  const n = Math.max(1, count)
  const index = ((raw % n) + n) % n
  return {
    observe: setNode,
    index,
    reduced,
    paused,
    running: !paused && inView,
    setPaused,
    go: (i: number) => setIndex(i),
    next: () => setIndex((i) => i + 1),
    prev: () => setIndex((i) => i - 1),
  }
}

/** One segment of a progress row. The active one fills, then calls onDone. */
export function Progress({
  state,
  running,
  seconds = 5,
  onDone,
  className,
}: {
  state: "done" | "active" | "todo"
  running: boolean
  seconds?: number
  onDone: () => void
  className?: string
}) {
  return (
    <span className={cn("relative block h-[3px] overflow-hidden rounded-full bg-current/20", className)}>
      {state !== "todo" ? (
        <span
          className={cn("absolute inset-0 origin-left bg-current", state === "active" && styles.fill)}
          style={{ animationDuration: `${seconds}s`, animationPlayState: running ? "running" : "paused" }}
          onAnimationEnd={state === "active" ? onDone : undefined}
        />
      ) : null}
    </span>
  )
}

export function PauseButton({ paused, onToggle, className }: { paused: boolean; onToggle: () => void; className?: string }) {
  const { copy, reduced } = useCopyAndMotion()
  if (reduced) return null
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={paused ? copy.play : copy.pause}
      className={cn("grid size-9 shrink-0 place-items-center rounded-full", className)}
    >
      {paused ? <Play className="size-3.5 fill-current" /> : <Pause className="size-3.5 fill-current" />}
    </button>
  )
}

function useCopyAndMotion() {
  const { locale } = useLocale()
  return { copy: PREVIEW_COPY[locale], reduced: useMediaQuery(REDUCED_MOTION_QUERY) }
}

/** Horizontal swipe on touch screens; vertical scrolling stays with the page. */
export function useSwipe(onLeft: () => void, onRight: () => void) {
  const [start, setStart] = useState<{ x: number; y: number } | null>(null)
  return {
    onPointerDown: (e: React.PointerEvent) => setStart({ x: e.clientX, y: e.clientY }),
    onPointerUp: (e: React.PointerEvent) => {
      if (!start) return
      const dx = e.clientX - start.x
      const dy = e.clientY - start.y
      setStart(null)
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) (dx < 0 ? onLeft : onRight)()
    },
    onPointerCancel: () => setStart(null),
  }
}

/** The first fold: everything under the fixed header, minus the preview selector when shown. */
export function Fold({
  children,
  className,
  style,
  ref,
}: {
  children: ReactNode
  className?: string
  style?: React.CSSProperties
  ref?: React.Ref<HTMLElement>
}) {
  return (
    <section
      ref={ref}
      className={cn(
        "relative mt-16 flex h-[calc(100svh-4rem-var(--previa-bar,0px))] min-h-[31rem] flex-col overflow-hidden",
        className,
      )}
      style={style}
    >
      {children}
    </section>
  )
}
