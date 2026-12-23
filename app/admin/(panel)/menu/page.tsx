"use client"

import { withAdminData } from "@/components/admin/admin-shell"
import Image from "next/image"
import { useMemo, useState } from "react"
import { ArrowDown, ArrowUp, ImageOff, Loader2, Pencil, Plus, Trash2 } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { useAdmin, useAdminData } from "@/components/admin/admin-provider"
import { DishEditor, Text } from "@/components/admin/dish-editor"
import { sameData, TranslationFields } from "@/components/admin/translation-fields"
import { formatPrice } from "@/lib/money"
import type { Category, CategoryText, Dish } from "@/lib/types"
import { cn } from "@/lib/utils"

function MenuPage() {
  const [tab, setTab] = useState<"dishes" | "categories">("dishes")
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl">Cardápio</h1>
          <p className="mt-1 text-sm text-ink-soft">Pratos, preços, fotos e o que aparece em destaque na página inicial.</p>
        </div>
        <div className="flex rounded-full bg-paper p-1 ring-1 ring-ink/10" role="tablist">
          {(["dishes", "categories"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn("h-9 rounded-full px-4 text-sm font-medium", tab === t ? "bg-ink text-paper" : "text-ink-soft")}
            >
              {t === "dishes" ? "Pratos" : "Categorias"}
            </button>
          ))}
        </div>
      </div>
      {tab === "dishes" ? <Dishes /> : <Categories />}
    </div>
  )
}

function Dishes() {
  const { dishes, categories, settings } = useAdminData()
  const { patchDish, moveDish } = useAdmin()
  const [editing, setEditing] = useState<Dish | null>(null)
  const [open, setOpen] = useState(false)
  const [newIn, setNewIn] = useState<string | null>(null)

  const groups = useMemo(() => {
    const sorted = [...dishes].sort((a, b) => a.position - b.position)
    const cats = [...categories].sort((a, b) => a.position - b.position)
    const out: { id: string | null; name: string; dishes: Dish[] }[] = cats.map((c) => ({
      id: c.id,
      name: c.name,
      dishes: sorted.filter((d) => d.categoryId === c.id),
    }))
    const known = new Set(cats.map((c) => c.id))
    const loose = sorted.filter((d) => !d.categoryId || !known.has(d.categoryId))
    if (loose.length) out.push({ id: null, name: "Sem categoria", dishes: loose })
    return out
  }, [dishes, categories])

  const openEditor = (dish: Dish | null, categoryId: string | null = null) => {
    setEditing(dish)
    setNewIn(categoryId)
    setOpen(true)
  }

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">
          {dishes.filter((d) => d.inShowcase).length} em destaque · {dishes.filter((d) => !d.available).length} esgotados
        </p>
        <button
          type="button"
          onClick={() => openEditor(null, categories[0]?.id ?? null)}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-medium text-paper"
        >
          <Plus className="size-4" />
          Adicionar prato
        </button>
      </div>

      {dishes.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-ink/15 px-6 py-16 text-center">
          <p className="font-display text-2xl">Nenhum prato ainda</p>
          <p className="mt-1 text-sm text-ink-soft">Cadastre o primeiro prato ou importe o cardápio de exemplo na tela inicial.</p>
        </div>
      ) : null}

      <div className="mt-6 space-y-8">
        {groups.map((g) => (
          <section key={g.id ?? "none"}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-2xl">{g.name}</h2>
              <button
                type="button"
                onClick={() => openEditor(null, g.id)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink-soft hover:bg-ink/5 hover:text-ink"
              >
                <Plus className="size-4" />
                Adicionar aqui
              </button>
            </div>
            {g.dishes.length === 0 ? (
              <p className="rounded-2xl bg-paper px-5 py-6 text-sm text-ink-soft ring-1 ring-ink/8">Nenhum prato nesta categoria.</p>
            ) : (
              <ul className="overflow-hidden rounded-3xl bg-paper ring-1 ring-ink/8">
                {g.dishes.map((d, i) => (
                  <li key={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line p-3 last:border-b-0 sm:flex-nowrap sm:p-4">
                    <button type="button" onClick={() => openEditor(d)} className="flex min-w-0 flex-1 items-center gap-3 text-left sm:gap-4">
                      <span className={cn("relative size-14 shrink-0 overflow-hidden rounded-full bg-bone", !d.available && "opacity-50 grayscale")}>
                        {d.imageUrl ? (
                          <Image src={d.imageUrl} alt="" fill sizes="56px" unoptimized={d.imageUrl.startsWith("data:")} className="scale-[1.03] object-cover" />
                        ) : (
                          <ImageOff className="absolute inset-0 m-auto size-5 text-ink-soft" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{d.name}</span>
                        <span className="tabular block text-sm text-ink-soft">
                          {formatPrice(d.priceCents, settings.currency, settings.locale)}
                          {!d.available ? <span className="ml-2 font-semibold text-brand">Esgotado</span> : null}
                          {d.featured ? <span className="ml-2">· Escolha do chef</span> : null}
                        </span>
                      </span>
                    </button>

                    <div className="flex w-full items-center gap-4 sm:w-auto">
                      <label className="relative flex items-center gap-2 text-xs font-medium text-ink-soft pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:-inset-y-3">
                        <Switch checked={d.available} onCheckedChange={(v) => void patchDish(d, { available: v })} aria-label={`${d.name} disponível`} />
                        Disponível
                      </label>
                      <label className="relative flex items-center gap-2 text-xs font-medium text-ink-soft pointer-coarse:after:absolute pointer-coarse:after:-inset-x-1 pointer-coarse:after:-inset-y-3">
                        <Switch checked={d.inShowcase} onCheckedChange={(v) => void patchDish(d, { inShowcase: v })} aria-label={`${d.name} em destaque`} />
                        Destaque
                      </label>
                      <div className="ml-auto flex items-center">
                        <IconButton label={`Subir ${d.name}`} disabled={i === 0} onClick={() => void moveDish(d.id, -1)}>
                          <ArrowUp className="size-4" />
                        </IconButton>
                        <IconButton label={`Descer ${d.name}`} disabled={i === g.dishes.length - 1} onClick={() => void moveDish(d.id, 1)}>
                          <ArrowDown className="size-4" />
                        </IconButton>
                        <IconButton label={`Editar ${d.name}`} onClick={() => openEditor(d)}>
                          <Pencil className="size-4" />
                        </IconButton>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <DishEditor dish={editing} open={open} onOpenChange={setOpen} defaultCategoryId={newIn} />
    </>
  )
}

function Categories() {
  const { categories, dishes } = useAdminData()
  const { saveCategory, deleteCategory, moveCategory } = useAdmin()
  const sorted = [...categories].sort((a, b) => a.position - b.position)
  const [adding, setAdding] = useState({ name: "", note: "" })
  const [busy, setBusy] = useState(false)

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <ul className="space-y-3">
        {sorted.length === 0 ? (
          <li className="rounded-3xl border border-dashed border-ink/15 px-6 py-12 text-center text-sm text-ink-soft">Nenhuma categoria ainda.</li>
        ) : null}
        {sorted.map((c, i) => (
          <CategoryRow
            key={c.id}
            category={c}
            count={dishes.filter((d) => d.categoryId === c.id).length}
            first={i === 0}
            last={i === sorted.length - 1}
            onSave={(name, note, translations) => saveCategory({ id: c.id, name, note, position: c.position, translations })}
            onDelete={() => deleteCategory(c.id)}
            onMove={(dir) => moveCategory(c.id, dir)}
          />
        ))}
      </ul>

      <form
        className="self-start rounded-3xl bg-paper p-5 ring-1 ring-ink/8"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!adding.name.trim()) return
          setBusy(true)
          const res = await saveCategory({ ...adding, position: sorted.length ? sorted[sorted.length - 1].position + 1 : 0 })
          setBusy(false)
          if (res.ok) setAdding({ name: "", note: "" })
        }}
      >
        <h2 className="font-display text-xl">Nova categoria</h2>
        <div className="mt-4 space-y-4">
          <Text label="Nome" value={adding.name} onChange={(name) => setAdding((a) => ({ ...a, name }))} placeholder="Ex.: Bebidas" />
          <Text label="Observação" hint="Opcional. Ex.: “Até o meio-dia”" value={adding.note} onChange={(note) => setAdding((a) => ({ ...a, note }))} />
        </div>
        <button type="submit" disabled={busy || !adding.name.trim()} className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink text-sm font-medium text-paper disabled:opacity-40">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          Adicionar categoria
        </button>
      </form>
    </div>
  )
}

function CategoryRow({
  category,
  count,
  first,
  last,
  onSave,
  onDelete,
  onMove,
}: {
  category: Category
  count: number
  first: boolean
  last: boolean
  onSave: (name: string, note: string, translations: Category["translations"]) => Promise<unknown>
  onDelete: () => Promise<unknown>
  onMove: (dir: -1 | 1) => Promise<unknown>
}) {
  const [name, setName] = useState(category.name)
  const [note, setNote] = useState(category.note)
  const [translations, setTranslations] = useState(category.translations)
  const dirty =
    name !== category.name || note !== category.note || !sameData(translations ?? {}, category.translations ?? {})
  return (
    <li className="rounded-3xl bg-paper p-4 ring-1 ring-ink/8 sm:p-5">
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Text label="Nome" value={name} onChange={setName} />
        <Text label="Observação" value={note} onChange={setNote} />
        <div className="flex items-center gap-1">
          <IconButton label="Subir" disabled={first} onClick={() => void onMove(-1)}>
            <ArrowUp className="size-4" />
          </IconButton>
          <IconButton label="Descer" disabled={last} onClick={() => void onMove(1)}>
            <ArrowDown className="size-4" />
          </IconButton>
          <IconButton
            label={`Excluir ${category.name}`}
            onClick={() => {
              if (confirm(`Excluir “${category.name}”? ${count} ${count === 1 ? "prato vai" : "pratos vão"} para “Sem categoria”.`)) void onDelete()
            }}
          >
            <Trash2 className="size-4" />
          </IconButton>
        </div>
      </div>
      <div className="mt-3">
        <TranslationFields<CategoryText> value={translations} onChange={setTranslations}>
          {(text, patch, _lang, language) => (
            <>
              <Text label={`Nome (${language})`} value={text.name ?? ""} onChange={(v) => patch({ name: v })} />
              <Text label={`Observação (${language})`} value={text.note ?? ""} onChange={(v) => patch({ note: v })} />
            </>
          )}
        </TranslationFields>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-ink-soft">{count} {count === 1 ? "prato" : "pratos"}</span>
        {dirty ? (
          <div className="flex gap-2">
            <button type="button" onClick={() => { setName(category.name); setNote(category.note); setTranslations(category.translations) }} className="h-9 rounded-full px-3 text-sm">
              Desfazer
            </button>
            <button type="button" onClick={() => void onSave(name, note, translations)} className="h-9 rounded-full bg-ink px-4 text-sm font-medium text-paper">
              Salvar
            </button>
          </div>
        ) : null}
      </div>
    </li>
  )
}

function IconButton({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-10 place-items-center rounded-full text-ink-soft hover:bg-ink/5 hover:text-ink disabled:opacity-25"
    >
      {children}
    </button>
  )
}

export default withAdminData(MenuPage)
