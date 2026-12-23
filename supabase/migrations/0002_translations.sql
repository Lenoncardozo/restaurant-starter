-- English and Spanish versions of the menu texts. Portuguese stays in the normal
-- columns and is shown whenever a translation is empty. Settings translations
-- live inside settings.data, so they need no column. Safe to run again.
alter table public.categories add column if not exists translations jsonb not null default '{}'::jsonb;
alter table public.dishes add column if not exists translations jsonb not null default '{}'::jsonb;
