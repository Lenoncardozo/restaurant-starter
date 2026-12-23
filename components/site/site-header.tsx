"use client"

import { useLocale } from "@/components/providers/locale-provider"
import Link from "next/link"
import Image from "next/image"
import { useEffect, useState } from "react"
import { Menu, ShoppingBag, X } from "lucide-react"
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { useCart } from "@/components/providers/cart-provider"
import { useStore } from "@/components/providers/store-provider"
import { LocaleSwitcher } from "./locale-switcher"
import { OpenStatus } from "./open-status"
import { cn } from "@/lib/utils"

const LINKS = [
  { href: "/#plates", key: "tonight" },
  { href: "/#menu", key: "menu" },
  { href: "/#story", key: "story" },
  { href: "/#visit", key: "visit" },
] as const

export function Wordmark({ className }: { className?: string }) {
  const { settings } = useStore()
  if (settings.logoUrl) {
    return (
      <span className={cn("relative block h-9 w-32", className)}>
        <Image
          src={settings.logoUrl}
          alt={settings.name}
          fill
          sizes="128px"
          unoptimized={settings.logoUrl.startsWith("data:")}
          className="object-contain object-left"
        />
      </span>
    )
  }
  return (
    <span className={cn("block truncate pr-1 font-display text-[1.35rem] leading-tight sm:text-[1.65rem] font-[460] tracking-[-0.02em] italic", className)}>
      {settings.name}
    </span>
  )
}

export function SiteHeader() {
  const { t } = useLocale()
  const { count, setOpen, ready } = useCart()
  const { mode } = useStore()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-ink px-4 py-2 text-paper focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t.header.skip}
      </a>
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow,backdrop-filter] duration-300",
        scrolled ? "bg-bone/85 shadow-[0_1px_0_var(--line)] backdrop-blur-md" : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:gap-6 sm:px-8 lg:px-12">
        <Link href="/" className="-my-2 min-w-0 py-2 text-ink" aria-label={t.header.home}>
          <Wordmark />
        </Link>
        {mode === "demo" ? (
          <Link
            href="/admin"
            title={t.header.demoTitle}
            className="-ml-1 rounded-full bg-ink/8 max-[430px]:hidden sm:-ml-3 px-2.5 py-1 text-[0.6875rem] font-semibold tracking-wider text-ink-soft uppercase transition hover:bg-ink hover:text-paper"
          >
            {t.header.demo}
          </Link>
        ) : null}

        <nav aria-label={t.header.mainNav} className="ml-2 hidden items-center gap-6 lg:flex xl:ml-6 xl:gap-7">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="relative text-[0.9375rem] font-medium text-ink/75 transition hover:text-ink pointer-coarse:after:absolute pointer-coarse:after:-inset-x-2 pointer-coarse:after:-inset-y-3"
            >
              {t.header[l.key]}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-4">
          <OpenStatus className="hidden xl:inline-flex" />
          <LocaleSwitcher />
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="relative inline-flex h-11 items-center gap-2 rounded-full bg-ink pr-4 pl-3.5 text-[0.9375rem] font-medium text-paper transition hover:bg-ink/85"
            aria-label={t.header.orderAria(count)}
          >
            <ShoppingBag className="size-[1.1rem]" />
            <span className="hidden sm:inline">{t.header.order}</span>
            <span
              className={cn(
                "tabular grid min-w-5 place-items-center rounded-full px-1.5 text-xs leading-5 font-semibold transition",
                ready && count > 0 ? "bg-brand text-white" : "bg-paper/15 text-paper/80",
              )}
            >
              {ready ? count : 0}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="grid size-11 place-items-center rounded-full text-ink ring-1 ring-ink/15 lg:hidden"
            aria-label={t.header.openNav}
          >
            <Menu className="size-5" />
          </button>
        </div>
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="top" showCloseButton={false} className="border-0 bg-bone px-4 pt-3 pb-8">
          <div className="flex h-12 items-center justify-between">
            <SheetTitle className="text-ink">
              <Wordmark />
            </SheetTitle>
            <SheetClose
              render={<button type="button" className="grid size-11 place-items-center rounded-full ring-1 ring-ink/15" />}
            >
              <X className="size-5" />
              <span className="sr-only">{t.header.closeNav}</span>
            </SheetClose>
          </div>
          <nav aria-label={t.header.mobileNav} className="mt-6 flex flex-col">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="border-b border-line py-4 font-display text-3xl text-ink"
              >
                {t.header[l.key]}
              </a>
            ))}
          </nav>
          <OpenStatus className="mt-6" />
        </SheetContent>
      </Sheet>
    </header>
    </>
  )
}
