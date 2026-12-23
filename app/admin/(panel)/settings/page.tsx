"use client"

import { withAdminData } from "@/components/admin/admin-shell"
import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { useAdmin, useAdminData } from "@/components/admin/admin-provider"
import { Text, Toggle } from "@/components/admin/dish-editor"
import { ImageField } from "@/components/admin/image-field"
import { sameData, TranslationFields } from "@/components/admin/translation-fields"
import { DAY_LABELS } from "@/lib/hours"
import { parsePriceToCents, priceInput } from "@/lib/money"
import { DAY_KEYS, type Settings, type SettingsText, type StoryStat } from "@/lib/types"
import { cn } from "@/lib/utils"

type Money = { deliveryFee: string; deliveryMinimum: string }

function SettingsPage() {
  const { settings } = useAdminData()
  const { saveSettings } = useAdmin()
  const [s, setS] = useState<Settings>(settings)
  const [money, setMoney] = useState<Money>({
    deliveryFee: priceInput(settings.deliveryFeeCents),
    deliveryMinimum: priceInput(settings.deliveryMinimumCents),
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const dirty =
    !sameData(s, settings) ||
    money.deliveryFee !== priceInput(settings.deliveryFeeCents) ||
    money.deliveryMinimum !== priceInput(settings.deliveryMinimumCents)

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setS((x) => ({ ...x, [key]: value }))
    setErrors((e) => ({ ...e, [key]: "" }))
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const fee = parsePriceToCents(money.deliveryFee)
    const min = parsePriceToCents(money.deliveryMinimum)
    if (fee === null || min === null) {
      setErrors({ deliveryFeeCents: fee === null ? "Informe um valor" : "", deliveryMinimumCents: min === null ? "Informe um valor" : "" })
      return
    }
    setSaving(true)
    const res = await saveSettings({ ...s, deliveryFeeCents: fee, deliveryMinimumCents: min })
    setSaving(false)
    if (!res.ok) {
      setErrors(res.fields ?? {})
      const first = Object.keys(res.fields ?? {})[0]
      if (first) document.getElementById(`sec-${sectionOf(first)}`)?.scrollIntoView({ behavior: "smooth" })
    }
  }

  return (
    <form onSubmit={save} noValidate>
      <h1 className="font-display text-4xl">Ajustes</h1>
      <p className="mt-1 text-sm text-ink-soft">Tudo aqui atualiza o site quando você salva. Não precisa mexer em código.</p>

      <div className="mt-8 space-y-6 pb-24">
        <Section id="restaurant" title="Restaurante">
          <ImageField label="Logo (opcional)" kind="logo" round={false} value={s.logoUrl} onChange={(v) => set("logoUrl", v)} />
          <p className="-mt-2 text-xs text-ink-soft">Sem logo, o nome aparece na fonte serifada em itálico do site.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Text label="Nome" value={s.name} onChange={(v) => set("name", v)} error={errors.name} />
            <Text label="Slogan" value={s.tagline} onChange={(v) => set("tagline", v)} error={errors.tagline} />
          </div>
          <Text label="Descrição curta" hint="Aparece no rodapé e nos buscadores." value={s.description} onChange={(v) => set("description", v)} error={errors.description} multiline />
        </Section>

        <Section id="contact" title="Contato e endereço">
          <div className="grid gap-4 sm:grid-cols-2">
            <Text label="Telefone / WhatsApp" value={s.phone} onChange={(v) => set("phone", v)} error={errors.phone} inputMode="tel" />
            <Text label="E-mail" value={s.email} onChange={(v) => set("email", v)} error={errors.email} inputMode="email" />
            <Text label="Rua e número" value={s.addressLine} onChange={(v) => set("addressLine", v)} error={errors.addressLine} />
            <div className="grid grid-cols-2 gap-4">
              <Text label="Cidade" value={s.city} onChange={(v) => set("city", v)} error={errors.city} />
              <Text label="CEP" value={s.postcode} onChange={(v) => set("postcode", v)} error={errors.postcode} />
            </div>
          </div>
          <Text label="Link do mapa" hint="Cole o link de compartilhamento do Google Maps ou Apple Maps." value={s.mapUrl} onChange={(v) => set("mapUrl", v)} error={errors.mapUrl} />
          <Text label="Link do Instagram" value={s.instagramUrl} onChange={(v) => set("instagramUrl", v)} error={errors.instagramUrl} />
        </Section>

        <Section id="hours" title="Horário de funcionamento" description="Pedidos só são aceitos com o restaurante aberto. Horários no fuso do restaurante.">
          <div className="divide-y divide-line rounded-2xl bg-bone px-4">
            {DAY_KEYS.map((day) => {
              const h = s.hours[day]
              const setDay = (patch: Partial<typeof h>) => set("hours", { ...s.hours, [day]: { ...h, ...patch } })
              return (
                <div key={day} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="w-32 font-medium">{DAY_LABELS[day]}</span>
                  <label className="flex items-center gap-2 text-sm text-ink-soft">
                    <input type="checkbox" checked={!h.closed} onChange={(e) => setDay({ closed: !e.target.checked })} className="size-4 accent-ink" />
                    Abre
                  </label>
                  <div className={cn("ml-auto flex items-center gap-2", h.closed && "pointer-events-none opacity-35")}>
                    <input type="time" value={h.open} onChange={(e) => setDay({ open: e.target.value })} aria-label={`${DAY_LABELS[day]}: abre às`} className="h-10 rounded-lg bg-paper px-2 text-sm ring-1 ring-ink/12" />
                    <span className="text-ink-soft">–</span>
                    <input type="time" value={h.close} onChange={(e) => setDay({ close: e.target.value })} aria-label={`${DAY_LABELS[day]}: fecha às`} className="h-10 rounded-lg bg-paper px-2 text-sm ring-1 ring-ink/12" />
                  </div>
                </div>
              )
            })}
          </div>
          {errors.hours ? <p className="text-sm text-destructive">Confira os horários: {errors.hours}</p> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Text label="Fuso horário" hint="Ex.: America/Sao_Paulo" value={s.timezone} onChange={(v) => set("timezone", v)} error={errors.timezone} />
            <div className="grid grid-cols-2 gap-4">
              <Text label="Moeda" hint="BRL, USD, EUR…" value={s.currency} onChange={(v) => set("currency", v.toUpperCase())} error={errors.currency} maxLength={3} />
              <Text label="Formato" hint="pt-BR, en-US…" value={s.locale} onChange={(v) => set("locale", v)} error={errors.locale} />
            </div>
          </div>
        </Section>

        <Section id="ordering" title="Pedidos" description="O cliente paga na retirada ou na entrega. Nenhum pagamento é feito online.">
          <div className="divide-y divide-line rounded-2xl bg-bone px-4">
            <Toggle label="Aceitar pedidos online" checked={s.orderingEnabled} onChange={(v) => set("orderingEnabled", v)} />
            <Toggle label="Retirada" checked={s.pickupEnabled} onChange={(v) => set("pickupEnabled", v)} />
            <Toggle label="Entrega" checked={s.deliveryEnabled} onChange={(v) => set("deliveryEnabled", v)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Text label="Taxa de entrega" value={money.deliveryFee} onChange={(v) => setMoney((m) => ({ ...m, deliveryFee: v }))} error={errors.deliveryFeeCents} inputMode="decimal" />
            <Text label="Pedido mínimo" value={money.deliveryMinimum} onChange={(v) => setMoney((m) => ({ ...m, deliveryMinimum: v }))} error={errors.deliveryMinimumCents} inputMode="decimal" />
            <Text
              label="Preparo (minutos)"
              value={String(s.prepMinutes)}
              onChange={(v) => set("prepMinutes", Number(v.replace(/\D/g, "")) || 0)}
              error={errors.prepMinutes}
              inputMode="numeric"
            />
          </div>
          <Text label="Aviso de entrega" hint="Aparece na finalização. Ex.: sua área de entrega." value={s.deliveryNote} onChange={(v) => set("deliveryNote", v)} error={errors.deliveryNote} />
        </Section>

        <Section id="website" title="Site">
          <Text label="Título da página inicial" value={s.heroTitle} onChange={(v) => set("heroTitle", v)} error={errors.heroTitle} />
          <Text label="Introdução da página inicial" value={s.heroIntro} onChange={(v) => set("heroIntro", v)} error={errors.heroIntro} multiline />
          <Text label="Título da história" value={s.storyTitle} onChange={(v) => set("storyTitle", v)} error={errors.storyTitle} />
          <Text label="História" hint="Deixe uma linha em branco entre os parágrafos." value={s.storyBody} onChange={(v) => set("storyBody", v)} error={errors.storyBody} multiline />
          <StatFields legend="Destaques da história (até 3)" value={s.storyStats} onChange={(v) => set("storyStats", v)} />
          {errors.storyStats ? <p className="text-sm text-destructive">Preencha número e legenda em cada destaque.</p> : null}
          <TranslationFields<SettingsText> value={s.translations} onChange={(v) => set("translations", v)}>
            {(text, patch, lang, language) => (
              <>
                <Text label={`Slogan (${language})`} value={text.tagline ?? ""} onChange={(v) => patch({ tagline: v })} />
                <Text label={`Descrição curta (${language})`} value={text.description ?? ""} onChange={(v) => patch({ description: v })} multiline />
                <Text label={`Título da página inicial (${language})`} value={text.heroTitle ?? ""} onChange={(v) => patch({ heroTitle: v })} />
                <Text label={`Introdução (${language})`} value={text.heroIntro ?? ""} onChange={(v) => patch({ heroIntro: v })} multiline />
                <Text label={`Título da história (${language})`} value={text.storyTitle ?? ""} onChange={(v) => patch({ storyTitle: v })} />
                <Text label={`História (${language})`} value={text.storyBody ?? ""} onChange={(v) => patch({ storyBody: v })} multiline />
                <Text label={`Aviso de entrega (${language})`} value={text.deliveryNote ?? ""} onChange={(v) => patch({ deliveryNote: v })} />
                <StatFields key={lang} legend={`Destaques (${language})`} value={text.storyStats ?? []} onChange={(v) => patch({ storyStats: v })} />
              </>
            )}
          </TranslationFields>
          {errors.translations ? <p className="text-sm text-destructive">Confira as traduções: {errors.translations}</p> : null}
          <div>
            <label className="text-sm font-medium" htmlFor="brand">Cor de destaque</label>
            <p className="text-xs text-ink-soft">Usada em detalhes como o contador do carrinho e o selo de esgotado.</p>
            <div className="mt-2 flex items-center gap-3">
              <input id="brand" type="color" value={s.brandAccent} onChange={(e) => set("brandAccent", e.target.value)} className="h-11 w-16 cursor-pointer rounded-lg bg-transparent" />
              <span className="tabular text-sm text-ink-soft">{s.brandAccent}</span>
            </div>
          </div>
        </Section>
      </div>

      {/* Save bar */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-16 z-30 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur transition lg:bottom-0 lg:left-[15.5rem]",
          dirty ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
        )}
      >
        <div className="mx-auto flex max-w-[1200px] items-center justify-end gap-3 sm:px-4">
          <span className="mr-auto hidden text-sm text-ink-soft sm:inline">Alterações não salvas</span>
          <button
            type="button"
            onClick={() => {
              setS(settings)
              setMoney({ deliveryFee: priceInput(settings.deliveryFeeCents), deliveryMinimum: priceInput(settings.deliveryMinimumCents) })
              setErrors({})
            }}
            className="h-11 shrink-0 rounded-full px-4 text-sm font-medium whitespace-nowrap"
          >
            Descartar
          </button>
          <button type="submit" disabled={saving} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-ink px-6 text-sm font-medium whitespace-nowrap text-paper disabled:opacity-60">
            {saving ? <Loader2 className="size-4 animate-spin" /> : null}
            Salvar alterações
          </button>
        </div>
      </div>
    </form>
  )
}

/** Up to three "number + caption" highlights. Removing both fields removes the highlight. */
function StatFields({ legend, value, onChange }: { legend: string; value: StoryStat[]; onChange: (v: StoryStat[]) => void }) {
  const set = (i: number, patch: Partial<StoryStat>) => {
    const next = [0, 1, 2].map((n) => ({ ...(value[n] ?? { value: "", label: "" }), ...(n === i ? patch : {}) }))
    onChange(next.filter((s) => s.value || s.label))
  }
  const id = legend.replace(/\W+/g, "-")
  return (
    <fieldset>
      <legend className="text-sm font-medium">{legend}</legend>
      {[0, 1, 2].map((i) => (
        <div key={`${id}-${i}`} className="mt-2 grid grid-cols-[5rem_minmax(0,1fr)] gap-2">
          <input aria-label={`${legend}: número ${i + 1}`} maxLength={8} value={value[i]?.value ?? ""} onChange={(e) => set(i, { value: e.target.value })} className="h-11 rounded-xl bg-bone px-3 ring-1 ring-ink/12" />
          <input aria-label={`${legend}: legenda ${i + 1}`} maxLength={40} value={value[i]?.label ?? ""} onChange={(e) => set(i, { label: e.target.value })} className="h-11 rounded-xl bg-bone px-3 ring-1 ring-ink/12" />
        </div>
      ))}
    </fieldset>
  )
}

function sectionOf(field: string) {
  if (["name", "tagline", "description", "logoUrl"].includes(field)) return "restaurant"
  if (["hours", "timezone", "currency", "locale"].includes(field)) return "hours"
  if (["orderingEnabled", "pickupEnabled", "deliveryEnabled", "deliveryFeeCents", "deliveryMinimumCents", "prepMinutes", "deliveryNote"].includes(field)) return "ordering"
  if (["heroTitle", "heroIntro", "storyTitle", "storyBody", "storyStats", "translations", "brandAccent"].includes(field)) return "website"
  return "contact"
}

function Section({ id, title, description, children }: { id: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section id={`sec-${id}`} className="scroll-mt-6 rounded-3xl bg-paper p-5 ring-1 ring-ink/8 sm:p-7">
      <h2 className="font-display text-2xl">{title}</h2>
      {description ? <p className="mt-1 text-sm text-ink-soft">{description}</p> : null}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  )
}

export default withAdminData(SettingsPage)
