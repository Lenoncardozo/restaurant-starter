import type { Metadata } from "next"
import Link from "next/link"
import { PREVIEWS } from "@/components/site/hero-previews/list"

/* Temporary: the current Hero and the five candidates side by side, each in a 375×812 screen. */

export const metadata: Metadata = { title: "Prévias da Hero", robots: { index: false, follow: false } }

const SCREENS = [{ label: "Atual", href: "/" }, ...PREVIEWS.map((p) => ({ label: `${p.id} · ${p.name}`, href: `/previa/${p.id}` }))]

export default function PreviewIndex() {
  return (
    <main className="min-h-svh p-4 md:p-6">
      <h1 className="font-display text-2xl">Hero no celular: atual e 5 versões</h1>

      {/* On a phone: open each one full screen. */}
      <ul className="mt-4 flex flex-col gap-2 md:hidden">
        {SCREENS.map((s) => (
          <li key={s.href}>
            <Link href={s.href} className="flex h-14 items-center rounded-full bg-paper px-5 font-medium ring-1 ring-ink/10">
              {s.label}
            </Link>
          </li>
        ))}
      </ul>

      {/* On a computer: all of them at once. */}
      <ul className="mt-5 hidden gap-5 overflow-x-auto pb-4 md:flex">
        {SCREENS.map((s) => (
          <li key={s.href} className="shrink-0">
            <a href={`${s.href}?limpo=1`} className="mb-2 block text-sm font-semibold underline underline-offset-4">
              {s.label}
            </a>
            <iframe
              src={`${s.href}?limpo=1`}
              title={s.label}
              width={375}
              height={812}
              className="rounded-[28px] bg-bone shadow-xl ring-1 ring-ink/15"
            />
          </li>
        ))}
      </ul>
    </main>
  )
}
