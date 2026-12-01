-- 75 Hard group tracker (the app at /habitkeeper/75hard/).
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste this file -> Run.
-- It only adds new tables (all named hard_*); the habitkeeper weigh-in tables are untouched.
-- Accounts are shared: the same email and password sign in to both apps.

-- ---------- tables ----------

create table public.hard_profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 30),
  diet text check (char_length(diet) <= 140),       -- the diet they committed to
  start_date date not null default current_date,    -- Day 1 of the current attempt
  attempt int not null default 1 check (attempt >= 1),
  best_day int not null default 0,                  -- furthest day reached on any attempt
  finished_on date,                                 -- set when all 75 days are done
  created_at timestamptz not null default now()
);

create table public.hard_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null default '75 Hard crew' check (char_length(name) between 1 and 40),
  invite_code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  created_by uuid not null references auth.users on delete cascade default auth.uid(),
  created_at timestamptz not null default now()
);

create table public.hard_members (
  group_id uuid not null references public.hard_groups on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  color_index int not null default 0,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table public.hard_days (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  date date not null,
  workout1 boolean not null default false,
  workout2 boolean not null default false,  -- the outdoor one
  diet boolean not null default false,
  water boolean not null default false,
  reading boolean not null default false,
  photo boolean not null default false,
  photo_path text,
  note text check (char_length(note) <= 500),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

create table public.hard_cheers (
  id uuid primary key default gen_random_uuid(),
  to_user uuid not null references auth.users on delete cascade,
  date date not null,
  from_user uuid not null references auth.users on delete cascade default auth.uid(),
  emoji text not null check (char_length(emoji) <= 8),
  created_at timestamptz not null default now(),
  unique (to_user, date, from_user, emoji)
);
create index on public.hard_cheers (to_user, date);

-- ---------- helpers ----------

create or replace function public.hard_is_member(grp uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from hard_members where group_id = grp and user_id = auth.uid());
$$;

-- True when the signed-in user and `other` share a 75 Hard group (or are the same person).
create or replace function public.hard_is_groupmate(other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select other = auth.uid() or exists (
    select 1 from hard_members a join hard_members b on a.group_id = b.group_id
    where a.user_id = auth.uid() and b.user_id = other
  );
$$;

create or replace function public.hard_create_group(group_name text default '75 Hard crew')
returns public.hard_groups language plpgsql security definer set search_path = public as $$
declare g hard_groups;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into hard_groups (name, created_by)
  values (coalesce(nullif(trim(group_name), ''), '75 Hard crew'), auth.uid()) returning * into g;
  insert into hard_members (group_id, user_id, color_index) values (g.id, auth.uid(), 0);
  return g;
end $$;

create or replace function public.hard_join_group(code text)
returns public.hard_groups language plpgsql security definer set search_path = public as $$
declare g hard_groups; n int;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into g from hard_groups where invite_code = upper(trim(code));
  if g.id is null then raise exception 'No group found with that invite code'; end if;
  select count(*) into n from hard_members where group_id = g.id;
  if n >= 20 then raise exception 'That group is full (20 people max)'; end if;
  insert into hard_members (group_id, user_id, color_index) values (g.id, auth.uid(), n)
  on conflict do nothing;
  return g;
end $$;

grant execute on function public.hard_create_group(text), public.hard_join_group(text) to authenticated;

-- ---------- row level security ----------

alter table public.hard_profiles enable row level security;
alter table public.hard_groups enable row level security;
alter table public.hard_members enable row level security;
alter table public.hard_days enable row level security;
alter table public.hard_cheers enable row level security;

create policy "read self and groupmates" on public.hard_profiles for select to authenticated using (public.hard_is_groupmate(id));
create policy "create own profile" on public.hard_profiles for insert to authenticated with check (id = auth.uid());
create policy "update own profile" on public.hard_profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "members read group" on public.hard_groups for select to authenticated using (public.hard_is_member(id));
create policy "creator renames group" on public.hard_groups for update to authenticated using (created_by = auth.uid());

create policy "members read members" on public.hard_members for select to authenticated using (public.hard_is_member(group_id));
create policy "leave group" on public.hard_members for delete to authenticated using (user_id = auth.uid());

create policy "groupmates read" on public.hard_days for select to authenticated using (public.hard_is_groupmate(user_id));
create policy "owner inserts" on public.hard_days for insert to authenticated with check (user_id = auth.uid());
create policy "owner updates" on public.hard_days for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "owner deletes" on public.hard_days for delete to authenticated using (user_id = auth.uid());

create policy "groupmates read" on public.hard_cheers for select to authenticated using (public.hard_is_groupmate(to_user));
create policy "cheer a groupmate" on public.hard_cheers for insert to authenticated
  with check (from_user = auth.uid() and public.hard_is_groupmate(to_user));
create policy "remove own cheer" on public.hard_cheers for delete to authenticated using (from_user = auth.uid());

-- ---------- progress photos ----------
-- Private bucket; files live at <user id>/<date>.jpg. Only the owner can see their own photos.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hard-photos', 'hard-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "75hard upload own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'hard-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "75hard replace own photos" on storage.objects for update to authenticated
  using (bucket_id = 'hard-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "75hard view own photos" on storage.objects for select to authenticated
  using (bucket_id = 'hard-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "75hard delete own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'hard-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- live updates ----------

alter publication supabase_realtime add table public.hard_profiles, public.hard_members, public.hard_days, public.hard_cheers;
