-- Phase 2 (not applied): cloud sync + staff accounts. Run once in the Supabase SQL editor.
create table if not exists mbt_profiles(id uuid primary key references auth.users on delete cascade,email text,name text,role text not null default 'staff',approved boolean not null default false,created_at timestamptz default now());
create table if not exists mbt_records(id text primary key,kind text not null,owner text not null,assignee text,data jsonb not null default '{}',updated_at bigint not null,deleted boolean not null default false);
create index if not exists mbt_records_upd on mbt_records(updated_at);
alter table mbt_profiles enable row level security;alter table mbt_records enable row level security;
create or replace function mbt_is_admin() returns boolean language sql stable as $$ select coalesce(auth.jwt()->>'email','')='mrbasem2781989@gmail.com' $$;
create or replace function mbt_is_member() returns boolean language sql security definer stable set search_path=public as $$ select mbt_is_admin() or exists(select 1 from mbt_profiles where id=auth.uid() and approved) $$;
create policy p_sel on mbt_profiles for select using(id=auth.uid() or mbt_is_admin());
create policy p_ins on mbt_profiles for insert with check((id=auth.uid() and role='staff' and approved=false) or mbt_is_admin());
create policy p_upd on mbt_profiles for update using(mbt_is_admin());
create policy r_sel on mbt_records for select using(mbt_is_admin() or (mbt_is_member() and (owner=auth.uid()::text or assignee=auth.uid()::text)));
create policy r_ins on mbt_records for insert with check(mbt_is_admin() or (mbt_is_member() and (owner=auth.uid()::text or assignee=auth.uid()::text)));
create policy r_upd on mbt_records for update using(mbt_is_admin() or (mbt_is_member() and (owner=auth.uid()::text or assignee=auth.uid()::text)));

-- ===== push reminders (added Dec 20, 2026) =====
create extension if not exists pg_cron;
create extension if not exists pg_net;
create table if not exists public.mbt_secrets (k text primary key, v text not null);
alter table public.mbt_secrets enable row level security;   -- no policies: service_role only
create table if not exists public.mbt_push (id text primary key, user_id uuid not null, endpoint text not null, p256dh text not null, auth text not null, ua text, enabled boolean not null default true, created_at timestamptz not null default now(), last_ok timestamptz, last_err text);
alter table public.mbt_push enable row level security;
create policy mbt_push_own on public.mbt_push for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
create table if not exists public.mbt_remind (id text primary key, user_id uuid not null, at timestamptz not null, title text not null, body text, item_id text, occ_key text, kind text, sent boolean not null default false, sent_at timestamptz, tries int not null default 0, created_at timestamptz not null default now());
create index if not exists mbt_remind_due_idx on public.mbt_remind (at) where sent=false;
create index if not exists mbt_remind_user_idx on public.mbt_remind (user_id);
alter table public.mbt_remind enable row level security;
create policy mbt_remind_own on public.mbt_remind for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
-- cron: every minute calls the push-cron edge function
select cron.schedule('mbt-push','* * * * *', $$
 select net.http_post(url:='https://sqxhttkblxkwvxckniev.supabase.co/functions/v1/push-cron',
  headers:=jsonb_build_object('Content-Type','application/json',
   'x-cron-key',(select v from public.mbt_secrets where k='cron_key'),
   'Authorization','Bearer <anon key>'),
  body:='{}'::jsonb, timeout_milliseconds:=15000);$$);
