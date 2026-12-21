-- Роля „napomnyane“ (30.11.2026, Ивайло — Росенка Симеонова): звъни САМО напомняния
-- преди уебинара на записаните за новото издание и на недошлите от миналото.
-- Вижда единствено /ekip/napomnyaniya (lib/team/roles.ts). Тук само се разширяват
-- проверките на ролята в team_members и team_invites — нищо друго не се пипа.

alter table public.team_members drop constraint if exists team_members_role_check;
alter table public.team_members
  add constraint team_members_role_check
  check (role = any (array['owner'::text, 'manager'::text, 'setter'::text, 'sales'::text, 'delivery'::text, 'marketing'::text, 'napomnyane'::text]));

alter table public.team_invites drop constraint if exists team_invites_role_check;
alter table public.team_invites
  add constraint team_invites_role_check
  check (role = any (array['manager'::text, 'setter'::text, 'sales'::text, 'delivery'::text, 'marketing'::text, 'napomnyane'::text]));
