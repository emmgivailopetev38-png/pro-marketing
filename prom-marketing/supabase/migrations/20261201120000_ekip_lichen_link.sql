-- Личен линк за вход без парола и имейл (01.12.2026, Ивайло — Росенка: „да не си
-- прави сама вход — да влиза наготово“). САМО за ролята „napomnyane“: маршрутът
-- /ekip/v/<токен> намира човека по sha256(токен) и му прави същата сесия като
-- нормалния вход. В базата стои само хешът (hex) и срокът — никога самият токен.
-- Само добавящо: две nullable колони + уникален индекс; старият код не ги ползва.

alter table public.team_members add column if not exists login_token_hash text;
alter table public.team_members add column if not exists login_token_expires_at timestamptz;

create unique index if not exists team_members_login_token_hash_key
  on public.team_members (login_token_hash)
  where login_token_hash is not null;

comment on column public.team_members.login_token_hash is
  'sha256 hex на личния линк /ekip/v/<токен> (само роля napomnyane); null = няма линк.';
comment on column public.team_members.login_token_expires_at is
  'До кога важи личният линк; след това /ekip/v/<токен> отказва.';
