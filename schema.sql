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
