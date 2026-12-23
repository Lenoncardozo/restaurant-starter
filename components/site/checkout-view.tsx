"use client"

import { useLocale } from "@/components/providers/locale-provider"
import Link from "next/link"
import { useEffect, useMemo, useRef, useState, useTransition } from "react"
import { AlertTriangle, ArrowLeft, Bike, Check, Info, Loader2, Store } from "lucide-react"
import { useStore } from "@/components/providers/store-provider"
import { useCart } from "@/components/providers/cart-provider"
import { placeOrder } from "@/app/actions/orders"
import { checkoutSchema, fieldErrors, MAX_QUANTITY } from "@/lib/checkout-schema"
import { describeStatus, localClock, openStatus, orderingWindow } from "@/lib/hours"
import { formatPrice } from "@/lib/money"
import { priceOrder } from "@/lib/pricing"
import { errorText, type Messages } from "@/lib/i18n/messages"
import { demoId, updateDemoDb } from "@/lib/demo-db"
import type { Fulfillment, Order, OrderItem } from "@/lib/types"
import { DishImage } from "./dish-image"
import { cn } from "@/lib/utils"

type Confirmation = {
  number: string
  demo: boolean
  fulfillment: Fulfillment
  items: OrderItem[]
  subtotalCents: number
  deliveryFeeCents: number
  totalCents: number
  requestedTime: string
  name: string
  address: string
}

const CONFIRM_KEY = "sorrel:last-order"

type FormError = { key: string; dishId?: string; dishName?: string; fulfillment?: Fulfillment }

/** The message for a failed order, in the visitor's language. */
function formErrorText(t: Messages, e: FormError, dishName: string) {
  if (e.key === "fulfillment") return errorText(t, `fulfillment_${e.fulfillment}`)
  if (e.key === "quantity" && dishName) return t.errors.max_quantity(dishName, MAX_QUANTITY)
  return errorText(t, e.key)
}

/** A random v4 UUID, also on plain-http origins where crypto.randomUUID is unavailable. */
function newCheckoutKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("")
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

export function CheckoutView() {
  const { t } = useLocale()
  const { settings, dishes, baseDishes, mode, applyLatest } = useStore()
  const cart = useCart()
  const fmt = (c: number) => formatPrice(c, settings.currency, settings.locale)

  const [fulfillment, setFulfillment] = useState<Fulfillment>(settings.pickupEnabled ? "pickup" : "delivery")
  const [form, setForm] = useState({ customerName: "", phone: "", email: "", address: "", notes: "", requestedTime: "", company: "" })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<FormError | null>(null)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  // The last confirmation, kept so a refresh doesn't lose it. Only shown while
  // the cart is empty: once the customer starts a new order, checkout wins.
  const [restored, setRestored] = useState<Confirmation | null>(null)
  const [pending, startTransition] = useTransition()
  const [now, setNow] = useState<Date | null>(null)
  const startedAt = useRef(0)
  // One key for this checkout: resubmitting (double tap, retry after a lost
  // connection) returns the same order instead of creating a second one.
  const checkoutKey = useRef("")

  useEffect(() => {
    startedAt.current = Date.now()
    checkoutKey.current = newCheckoutKey()
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clock and sessionStorage are only readable after hydration
    setNow(new Date())
    const t = setInterval(() => setNow(new Date()), 60_000)
    try {
      const saved = sessionStorage.getItem(CONFIRM_KEY)
      if (saved) setRestored(JSON.parse(saved))
    } catch {}
    return () => clearInterval(t)
  }, [])

  const status = now ? openStatus(settings.hours, now, settings.timezone) : null
  const orderWindow = useMemo(
    () => (now ? orderingWindow(settings.hours, now, settings.timezone, settings.prepMinutes) : null),
    [now, settings.hours, settings.timezone, settings.prepMinutes],
  )
  const slots = orderWindow && orderWindow.kind !== "closed" ? orderWindow.slots : []
  const preorder = orderWindow?.kind === "preorder"
  // Closed for the rest of today. A live site takes no orders; the demo lets
  // people try the checkout anyway and says so.
  const closedToday = orderWindow?.kind === "closed"
  const closedLive = mode === "live" && closedToday
  const statusText = status && now ? describeStatus(status, localClock(now, settings.timezone).day, t.status).toLowerCase() : ""

  // If the clock moves past the chosen slot (or into pre-order hours), make the customer choose again.
  const requestedTime = form.requestedTime && !slots.includes(form.requestedTime) ? "" : form.requestedTime

  const validLines = cart.lines.filter((l) => !l.problem)
  const deliveryFee = fulfillment === "delivery" ? settings.deliveryFeeCents : 0
  const belowMinimum = fulfillment === "delivery" && cart.subtotalCents < settings.deliveryMinimumCents
  const total = cart.subtotalCents + deliveryFee

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    if (errors[key]) setErrors((x) => ({ ...x, [key]: "" }))
  }

  function finish(c: Confirmation) {
    setConfirmation(c)
    try {
      sessionStorage.setItem(CONFIRM_KEY, JSON.stringify(c))
    } catch {}
    cart.clear()
    window.scrollTo({ top: 0 })
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)
    if (preorder && !requestedTime) {
      setErrors({ requestedTime: "choose_time" })
      setFormError({ key: "closed_choose" })
      document.querySelector<HTMLElement>('[name="requestedTime"]')?.focus()
      return
    }
    const payload = {
      ...form,
      requestedTime,
      fulfillment,
      items: validLines.map((l) => ({ dishId: l.dishId, quantity: l.quantity })),
      startedAt: startedAt.current,
      idempotencyKey: checkoutKey.current || undefined,
      expectedTotalCents: total,
    }
    const parsed = checkoutSchema.safeParse(payload)
    if (!parsed.success) {
      const fe = fieldErrors(parsed.error)
      setErrors(fe)
      setFormError({ key: fe.items ?? "check_fields" })
      document.querySelector<HTMLElement>(`[name="${Object.keys(fe)[0]}"]`)?.focus()
      return
    }

    startTransition(async () => {
      if (mode === "demo") {
        // Demo: same pricing rules, stored only in this browser.
        // The kitchen reads the order in Portuguese, so price with the original texts.
        const priced = priceOrder(baseDishes, settings, parsed.data.items, fulfillment)
        if (!priced.ok) {
          setFormError({ key: priced.code, dishId: priced.dishIds?.[0], dishName: priced.dishName, fulfillment })
          return
        }
        await new Promise((r) => setTimeout(r, 650))
        const stamp = new Date().toISOString()
        const number = `D-${Math.floor(1000 + Math.random() * 9000)}`
        const order: Order = {
          id: demoId("order"),
          number,
          status: "new",
          fulfillment,
          customerName: parsed.data.customerName,
          phone: parsed.data.phone,
          email: parsed.data.email,
          address: fulfillment === "delivery" ? parsed.data.address : "",
          notes: parsed.data.notes,
          requestedTime: parsed.data.requestedTime || null,
          items: priced.items,
          subtotalCents: priced.subtotalCents,
          deliveryFeeCents: priced.deliveryFeeCents,
          totalCents: priced.totalCents,
          createdAt: stamp,
          updatedAt: stamp,
          demo: true,
        }
        updateDemoDb((db) => ({ ...db, orders: [order, ...db.orders].slice(0, 100) }))
        finish({
          number,
          demo: true,
          fulfillment,
          items: priced.items,
          subtotalCents: priced.subtotalCents,
          deliveryFeeCents: priced.deliveryFeeCents,
          totalCents: priced.totalCents,
          requestedTime: parsed.data.requestedTime,
          name: parsed.data.customerName,
          address: order.address,
        })
        return
      }

      try {
        const res = await placeOrder(parsed.data)
        if (!res.ok) {
          setErrors(res.fields ?? {})
          setFormError({ key: res.code, dishId: res.dishIds?.[0], dishName: res.dishName, fulfillment })
          // Something changed on the restaurant's side (price, sold out, hours,
          // ordering paused): show the latest menu so the cart reflects it.
          // (Not router.refresh(): it can return a cached page from before the change.)
          if (res.latest) applyLatest(res.latest)
          return
        }
        finish({
          number: res.orderNumber,
          demo: false,
          fulfillment,
          items: res.items,
          subtotalCents: res.subtotalCents,
          deliveryFeeCents: res.deliveryFeeCents,
          totalCents: res.totalCents,
          requestedTime: parsed.data.requestedTime,
          name: parsed.data.customerName,
          address: parsed.data.address,
        })
      } catch {
        setFormError({ key: "unreachable" })
      }
    })
  }

  /* --------------------------------------------------------- confirmation */
  const shown = confirmation ?? (cart.ready && cart.lines.length === 0 ? restored : null)
  if (shown) {
    const c = shown
    return (
      <div className="mx-auto max-w-2xl px-4 pt-28 pb-24 sm:px-8">
        <div className="rounded-[2rem] bg-paper p-6 ring-1 ring-ink/5 sm:p-10">
          <div className={cn("grid size-14 place-items-center rounded-full", c.demo ? "bg-ink/8 text-ink" : "bg-[#3f8f4e] text-white")}>
            {c.demo ? <Info className="size-6" /> : <Check className="size-6" />}
          </div>
          <p className="eyebrow mt-6 text-ink-soft">{c.demo ? t.checkout.demoOrder : t.checkout.received} · #{c.number}</p>
          <h1 className="mt-2 font-display text-[clamp(2rem,6vw,3rem)] leading-[1.02] tracking-[-0.015em]">
            {c.demo ? t.checkout.demoNothing : t.checkout.thanks(c.name.split(" ")[0])}
          </h1>
          <p className="mt-4 text-ink-soft">
            {c.demo
              ? t.checkout.demoSaved
              : c.fulfillment === "pickup"
                ? t.checkout.pickupDone(c.requestedTime, settings.prepMinutes)
                : t.checkout.deliveryDone(c.requestedTime, c.address)}
          </p>
          {!c.demo ? (
            <p className="mt-3 text-sm text-ink-soft">
              {t.checkout.change}{" "}
              <a className="font-medium text-ink underline underline-offset-4" href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}>
                {settings.phone}
              </a>{" "}
              {t.checkout.quote(c.number)}
            </p>
          ) : null}

          <ul className="mt-8 border-t border-line">
            {c.items.map((i) => (
              <li key={i.dishId} className="flex justify-between gap-4 border-b border-line py-3 text-[0.9375rem]">
                <span>
                  <span className="tabular text-ink-soft">{i.quantity}×</span> {dishes.find((d) => d.id === i.dishId)?.name ?? i.name}
                </span>
                <span className="tabular">{fmt(i.lineTotalCents)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1.5 text-[0.9375rem]">
            {c.deliveryFeeCents ? (
              <div className="flex justify-between text-ink-soft">
                <dt>{t.checkout.delivery}</dt>
                <dd className="tabular">{fmt(c.deliveryFeeCents)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between font-display text-xl">
              <dt>{c.demo ? t.checkout.total : c.fulfillment === "pickup" ? t.checkout.toPayPickup : t.checkout.toPayDelivery}</dt>
              <dd className="tabular">{fmt(c.totalCents)}</dd>
            </div>
          </dl>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href="/"
              onClick={() => sessionStorage.removeItem(CONFIRM_KEY)}
              className="inline-flex h-12 items-center rounded-full bg-ink px-6 text-[0.9375rem] font-medium text-paper"
            >
              {t.checkout.back}
            </Link>
            {c.demo ? (
              <Link href="/admin/orders" className="inline-flex h-12 items-center rounded-full px-6 text-[0.9375rem] font-medium ring-1 ring-ink/20">
                {t.checkout.seeInDemo}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    )
  }

  /* ---------------------------------------------------------------- empty */
  if (cart.ready && validLines.length === 0 && !cart.hasProblems) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-36 pb-32 text-center">
        <p className="font-display text-4xl">{t.cart.empty}</p>
        <p className="mt-3 text-ink-soft">{t.cart.emptyHint}</p>
        <Link href="/#menu" className="mt-8 inline-flex h-12 items-center rounded-full bg-ink px-6 font-medium text-paper">
          {t.cart.browse}
        </Link>
      </div>
    )
  }

  const blocked = pending || cart.hasProblems || belowMinimum || !settings.orderingEnabled || Boolean(closedLive)

  /* ----------------------------------------------------------------- form */
  return (
    <div className="mx-auto max-w-[1200px] px-4 pt-24 pb-36 sm:px-8 lg:pb-24">
      <Link href="/#menu" className="inline-flex items-center gap-2 text-sm font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" />
        {t.checkout.keepBrowsing}
      </Link>
      <h1 className="mt-4 font-display text-[clamp(2.4rem,7vw,4rem)] leading-none tracking-[-0.02em]">{t.checkout.title}</h1>

      {mode === "demo" ? (
        <div className="mt-6 flex gap-3 rounded-2xl bg-ink px-5 py-4 text-sm text-paper">
          <Info className="mt-0.5 size-4 shrink-0" />
          <p>
            <strong className="font-semibold">{t.checkout.demoMode}</strong> {t.checkout.demoBanner}
          </p>
        </div>
      ) : null}
      {!settings.orderingEnabled ? (
        <div className="mt-6 flex gap-3 rounded-2xl bg-brand/10 px-5 py-4 text-sm text-ink">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-brand" />
          <p>{t.checkout.pausedBanner}</p>
        </div>
      ) : null}
      {settings.orderingEnabled && closedToday && statusText ? (
        <div className="mt-6 flex gap-3 rounded-2xl bg-brand/10 px-5 py-4 text-sm text-ink">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-brand" />
          {mode === "live" ? (
            <p>{t.checkout.closedLive(statusText)}</p>
          ) : (
            <p>{t.checkout.closedDemo(statusText)}</p>
          )}
        </div>
      ) : null}
      {settings.orderingEnabled && preorder && statusText ? (
        <div className="mt-6 flex gap-3 rounded-2xl bg-brand/10 px-5 py-4 text-sm text-ink">
          <Info className="mt-0.5 size-4 shrink-0 text-brand" />
          <p>{t.checkout.preorderBanner(statusText)}</p>
        </div>
      ) : null}

      <form onSubmit={submit} noValidate className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-14">
        <div className="space-y-10">
          {/* Method */}
          <fieldset>
            <legend className="font-display text-2xl">{t.checkout.how}</legend>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(
                [
                  { value: "pickup", label: t.checkout.pickup, note: t.checkout.pickupNote(settings.prepMinutes), icon: Store, enabled: settings.pickupEnabled },
                  {
                    value: "delivery",
                    label: t.checkout.delivery,
                    note: t.checkout.deliveryNote(fmt(settings.deliveryFeeCents), fmt(settings.deliveryMinimumCents)),
                    icon: Bike,
                    enabled: settings.deliveryEnabled,
                  },
                ] as const
              ).map((o) => (
                <label
                  key={o.value}
                  className={cn(
                    "flex cursor-pointer gap-4 rounded-2xl bg-paper p-4 ring-1 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink",
                    fulfillment === o.value ? "ring-2 ring-ink" : "ring-ink/10 hover:ring-ink/25",
                    !o.enabled && "cursor-not-allowed opacity-45",
                  )}
                >
                  <input
                    type="radio"
                    name="fulfillment"
                    value={o.value}
                    checked={fulfillment === o.value}
                    disabled={!o.enabled}
                    onChange={() => setFulfillment(o.value)}
                    className="sr-only"
                  />
                  <o.icon className="mt-0.5 size-5 shrink-0" />
                  <span>
                    <span className="block font-medium">{o.label}</span>
                    <span className="mt-0.5 block text-sm text-ink-soft">{o.enabled ? o.note : t.checkout.unavailableNow}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Time */}
          <fieldset>
            <legend className="font-display text-2xl">{t.checkout.when}</legend>
            <div className="mt-4 max-w-sm">
              <label htmlFor="requestedTime" className="text-sm font-medium">
                {preorder ? t.checkout.preorderFor : fulfillment === "pickup" ? t.checkout.pickupTime : t.checkout.deliveryTime}
              </label>
              <select
                id="requestedTime"
                name="requestedTime"
                value={requestedTime}
                onChange={set("requestedTime")}
                aria-invalid={!!errors.requestedTime}
                className={cn(
                  "mt-1.5 h-12 w-full rounded-xl bg-paper px-3.5 text-[0.9375rem] ring-1 ring-ink/15 focus:ring-2 focus:ring-ink focus:outline-none",
                  errors.requestedTime && "ring-2 ring-destructive",
                )}
              >
                {preorder ? (
                  <option value="" disabled>
                    {t.checkout.chooseTime}
                  </option>
                ) : (
                  <option value="">{closedToday && mode === "demo" ? t.checkout.asapDemo : t.checkout.asap}</option>
                )}
                {slots.map((s) => (
                  <option key={s} value={s}>
                    {t.checkout.todayAt(s)}
                  </option>
                ))}
              </select>
              {errors.requestedTime ? <p className="mt-1.5 text-sm text-destructive">{errorText(t, errors.requestedTime)}</p> : null}
            </div>
          </fieldset>

          {/* Details */}
          <fieldset>
            <legend className="font-display text-2xl">{t.checkout.details}</legend>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label={t.checkout.name} name="customerName" autoComplete="name" value={form.customerName} onChange={set("customerName")} error={errorText(t, errors.customerName)} />
              <Field label={t.checkout.phone} name="phone" type="tel" autoComplete="tel" inputMode="tel" value={form.phone} onChange={set("phone")} error={errorText(t, errors.phone)} hint={t.checkout.phoneHint} />
              <Field
                label={t.checkout.email}
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={set("email")}
                error={errorText(t, errors.email)}
                className="sm:col-span-2"
              />
              {fulfillment === "delivery" ? (
                <Field
                  label={t.checkout.address}
                  name="address"
                  autoComplete="street-address"
                  value={form.address}
                  onChange={set("address")}
                  error={errorText(t, errors.address)}
                  hint={settings.deliveryNote}
                  className="sm:col-span-2"
                  multiline
                />
              ) : null}
              <Field
                label={t.checkout.notes}
                name="notes"
                value={form.notes}
                onChange={set("notes")}
                error={errorText(t, errors.notes)}
                hint={t.checkout.notesHint}
                className="sm:col-span-2"
                multiline
              />
            </div>
            {/* Honeypot: hidden from people and screen readers. */}
            <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label>
                {t.checkout.company}
                <input tabIndex={-1} autoComplete="off" name="company" value={form.company} onChange={set("company")} />
              </label>
            </div>
          </fieldset>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[1.75rem] bg-paper p-5 ring-1 ring-ink/5 sm:p-6">
            <h2 className="font-display text-2xl">{t.checkout.yourOrder}</h2>
            <ul className="mt-4">
              {cart.lines.map((l) => (
                <li key={l.dishId} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0">
                  <DishImage src={l.dish?.imageUrl ?? null} alt="" sizes="44px" className="w-11 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.9375rem] font-medium">{l.dish?.name ?? t.cart.removed}</p>
                    {l.problem ? (
                      <p className="text-xs font-medium text-brand">{l.problem === "removed" ? t.cart.noLonger : t.cart.soldOut}</p>
                    ) : (
                      <p className="tabular text-sm text-ink-soft">× {l.quantity}</p>
                    )}
                  </div>
                  {!l.problem && l.dish ? <span className="tabular text-sm">{fmt(l.dish.priceCents * l.quantity)}</span> : null}
                </li>
              ))}
            </ul>
            {cart.hasProblems ? (
              <button type="button" onClick={cart.removeProblems} className="mt-2 text-sm font-medium text-brand underline underline-offset-4">
                {t.cart.removeUnavailable}
              </button>
            ) : null}
            <button type="button" onClick={() => cart.setOpen(true)} className="mt-2 block text-sm font-medium underline underline-offset-4">
              {t.checkout.editQuantities}
            </button>
            <dl className="mt-5 space-y-2 border-t border-line pt-4 text-[0.9375rem]">
              <div className="flex justify-between">
                <dt className="text-ink-soft">{t.cart.subtotal}</dt>
                <dd className="tabular">{fmt(cart.subtotalCents)}</dd>
              </div>
              {fulfillment === "delivery" ? (
                <div className="flex justify-between">
                  <dt className="text-ink-soft">{t.checkout.delivery}</dt>
                  <dd className="tabular">{fmt(deliveryFee)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between pt-1 font-display text-2xl">
                <dt>{t.checkout.total}</dt>
                <dd className="tabular">{fmt(total)}</dd>
              </div>
            </dl>
            {belowMinimum ? (
              <p className="mt-3 text-sm text-brand">
                {t.checkout.addMore(fmt(settings.deliveryMinimumCents - cart.subtotalCents))}
              </p>
            ) : null}
            <p className="mt-3 text-xs text-ink-soft">
              {mode === "live" ? t.checkout.finalPrices : t.checkout.noPayment}
            </p>

            {formError ? (
              <p role="alert" className="mt-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
                {formErrorText(t, formError, dishes.find((d) => d.id === formError.dishId)?.name ?? formError.dishName ?? "")}
              </p>
            ) : null}

            {/* Desktop submit */}
            <button
              type="submit"
              disabled={blocked}
              className="mt-5 hidden h-13 w-full items-center justify-center gap-2 rounded-full bg-ink text-[0.9375rem] font-medium text-paper transition hover:bg-ink/85 disabled:opacity-40 lg:flex"
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : null}
              {mode === "demo" ? t.checkout.placeDemo : t.checkout.place} · {fmt(total)}
            </button>
          </div>
        </aside>

        {/* Mobile submit bar */}
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bone/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
          <button
            type="submit"
            disabled={blocked}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-ink text-[0.9375rem] font-medium text-paper disabled:opacity-40"
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : null}
            {mode === "demo" ? t.checkout.placeDemo : t.checkout.place} · {fmt(total)}
          </button>
        </div>
      </form>
    </div>
  )
}

function Field({
  label,
  name,
  error,
  hint,
  className,
  multiline,
  ...props
}: {
  label: string
  name: string
  error?: string
  hint?: string
  className?: string
  multiline?: boolean
} & React.InputHTMLAttributes<HTMLInputElement> &
  React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = `f-${name}`
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  const cls = cn(
    "mt-1.5 w-full rounded-xl bg-paper px-3.5 text-[0.9375rem] ring-1 ring-ink/15 placeholder:text-ink-soft/60 focus:ring-2 focus:ring-ink focus:outline-none",
    error && "ring-2 ring-destructive",
  )
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {multiline ? (
        <textarea id={id} name={name} rows={3} aria-invalid={!!error} aria-describedby={describedBy} className={cn(cls, "py-3")} {...props} />
      ) : (
        <input id={id} name={name} aria-invalid={!!error} aria-describedby={describedBy} className={cn(cls, "h-12")} {...props} />
      )}
      {error ? (
        <p id={`${id}-err`} className="mt-1.5 text-sm text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink-soft">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
