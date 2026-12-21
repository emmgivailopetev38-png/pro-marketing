-- 15.12.2026 · Записите от разговорите на сетъра (/ekip, картата за звънене и картонът)
--   vid = 'glasova'  — „🎙 Кажи какво стана“: гласова бележка от микрофона (3–180 s);
--   vid = 'razgovor' — „📎 Качи запис на разговора“: файл от телефона (до 50 MB).
-- Файлът е в частния бъкет 'ekip-razgovori' (качва се от браузъра с подписан линк, слуша се
-- с подписан линк за 15 мин). Преписът: ElevenLabs Speech-to-Text.
--   prepis_status: 'chaka' (още се преписва) | 'gotov' | 'greshka' | 'bez_kluch' (няма ключ).
--   kachen_at — кога файлът е потвърден в бъкета; null = започнато, но некачено.
-- Достъп само през сървъра (service role): RLS е включен, без политики. Идемпотентна.

create table if not exists public.ekip_razgovor_zapisi (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts(id) on delete cascade,
  member_id uuid references public.team_members(id) on delete set null,
  chovek_key text not null,
  vid text not null check (vid in ('glasova', 'razgovor')),
  storage_path text not null unique,
  mime text not null,
  razmer bigint not null check (razmer > 0 and razmer <= 52428800),
  prodalzhitelnost_s numeric(8, 1) check (prodalzhitelnost_s is null or prodalzhitelnost_s >= 0),
  prepis text,
  prepis_status text not null default 'chaka' check (prepis_status in ('chaka', 'gotov', 'greshka', 'bez_kluch')),
  prepis_greshka text,
  kachen_at timestamptz,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ekip_razgovor_zapisi_contact_idx on public.ekip_razgovor_zapisi (contact_id, created_at desc);

alter table public.ekip_razgovor_zapisi enable row level security;
revoke all on public.ekip_razgovor_zapisi from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'ekip-razgovori',
  'ekip-razgovori',
  false,
  52428800,
  array['audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/aac', 'audio/amr', 'audio/ogg', 'audio/webm', 'audio/3gpp']
)
on conflict (id) do nothing;
