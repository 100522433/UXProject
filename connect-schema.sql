-- Navi Wroclawska Connect
-- Run this migration in the existing Supabase project after supabase-schema.sql.
-- It does not alter public.profiles or its Row-Level Security policies.

create table if not exists public.public_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  university text check (university is null or char_length(university) <= 150),
  nationality text check (nationality is null or char_length(nationality) <= 80),
  bio text check (bio is null or char_length(bio) <= 500),
  languages text[] not null default '{}',
  interests text[] not null default '{}',
  avatar_path text,
  is_discoverable boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (avatar_path is null or avatar_path like id::text || '/%')
);

create index if not exists public_profiles_discoverable_idx
  on public.public_profiles (is_discoverable, university, nationality);
create index if not exists public_profiles_languages_idx
  on public.public_profiles using gin (languages);
create index if not exists public_profiles_interests_idx
  on public.public_profiles using gin (interests);

create table if not exists public.blocked_users (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_user_id),
  check (blocker_id <> blocked_user_id)
);

create table if not exists public.connections (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);

create unique index if not exists connections_one_active_pair_idx
  on public.connections (least(requester_id, addressee_id), greatest(requester_id, addressee_id))
  where status in ('pending', 'accepted');
create index if not exists connections_requester_status_idx
  on public.connections (requester_id, status, created_at desc);
create index if not exists connections_addressee_status_idx
  on public.connections (addressee_id, status, created_at desc);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 2000),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);

create index if not exists messages_sender_recipient_created_idx
  on public.messages (sender_id, recipient_id, created_at desc);
create index if not exists messages_recipient_sender_created_idx
  on public.messages (recipient_id, sender_id, created_at desc);
create index if not exists messages_unread_recipient_idx
  on public.messages (recipient_id, created_at desc)
  where read_at is null;

create table if not exists public.user_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reported_user_id uuid not null references auth.users(id) on delete cascade,
  related_message_id uuid references public.messages(id) on delete set null,
  reason text not null check (char_length(btrim(reason)) between 1 and 1000),
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now(),
  check (reporter_id <> reported_user_id)
);

create index if not exists user_reports_status_created_idx
  on public.user_reports (status, created_at desc);
create index if not exists user_reports_reporter_created_idx
  on public.user_reports (reporter_id, created_at desc);

create or replace function public.connect_users_blocked(user_a uuid, user_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null
    and (auth.uid() = user_a or auth.uid() = user_b)
    and exists (
    select 1
    from public.blocked_users b
    where (b.blocker_id = user_a and b.blocked_user_id = user_b)
       or (b.blocker_id = user_b and b.blocked_user_id = user_a)
  );
$$;

create or replace function public.connect_can_message(user_a uuid, user_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null
    and (auth.uid() = user_a or auth.uid() = user_b)
    and user_a is not null
    and user_b is not null
    and user_a <> user_b
    and not public.connect_users_blocked(user_a, user_b)
    and exists (
      select 1
      from public.connections c
      where c.status = 'accepted'
        and (
          (c.requester_id = user_a and c.addressee_id = user_b)
          or (c.requester_id = user_b and c.addressee_id = user_a)
        )
    );
$$;

create or replace function public.connect_can_view_profile(profile_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() = profile_user_id
    or (
      auth.uid() is not null
      and not public.connect_users_blocked(auth.uid(), profile_user_id)
      and exists (
        select 1
        from public.public_profiles p
        where p.id = profile_user_id
          and (
            p.is_discoverable
            or exists (
              select 1
              from public.connections c
              where c.status in ('pending', 'accepted')
                and (
                  (c.requester_id = auth.uid() and c.addressee_id = profile_user_id)
                  or (c.requester_id = profile_user_id and c.addressee_id = auth.uid())
                )
            )
          )
      )
    );
$$;

revoke all on function public.connect_users_blocked(uuid, uuid) from public, anon;
revoke all on function public.connect_can_message(uuid, uuid) from public, anon;
revoke all on function public.connect_can_view_profile(uuid) from public, anon;
grant execute on function public.connect_users_blocked(uuid, uuid) to authenticated;
grant execute on function public.connect_can_message(uuid, uuid) to authenticated;
grant execute on function public.connect_can_view_profile(uuid) to authenticated;

create or replace function public.connect_guard_connection_update()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.id <> old.id
     or new.requester_id <> old.requester_id
     or new.addressee_id <> old.addressee_id
     or new.created_at <> old.created_at then
    raise exception 'Connection participants and creation time cannot be changed';
  end if;

  if auth.uid() <> old.addressee_id
     or old.status <> 'pending'
     or new.status not in ('accepted', 'declined') then
    raise exception 'Only the recipient can accept or decline a pending request';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists connect_guard_connection_update_trigger on public.connections;
create trigger connect_guard_connection_update_trigger
  before update on public.connections
  for each row execute function public.connect_guard_connection_update();

create or replace function public.connect_remove_connections_on_block()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  delete from public.connections c
  where (c.requester_id = new.blocker_id and c.addressee_id = new.blocked_user_id)
     or (c.requester_id = new.blocked_user_id and c.addressee_id = new.blocker_id);
  return new;
end;
$$;

drop trigger if exists connect_remove_connections_on_block_trigger on public.blocked_users;
create trigger connect_remove_connections_on_block_trigger
  after insert on public.blocked_users
  for each row execute function public.connect_remove_connections_on_block();

create or replace function public.connect_guard_message_update()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.id <> old.id
     or new.sender_id <> old.sender_id
     or new.recipient_id <> old.recipient_id
     or new.content <> old.content
     or new.created_at <> old.created_at then
    raise exception 'Message contents and participants cannot be changed';
  end if;

  if auth.uid() <> old.recipient_id or old.read_at is not null or new.read_at is null then
    raise exception 'Only the recipient can mark an unread message as read';
  end if;
  return new;
end;
$$;

drop trigger if exists connect_guard_message_update_trigger on public.messages;
create trigger connect_guard_message_update_trigger
  before update on public.messages
  for each row execute function public.connect_guard_message_update();

alter table public.public_profiles enable row level security;
alter table public.blocked_users enable row level security;
alter table public.connections enable row level security;
alter table public.messages enable row level security;
alter table public.user_reports enable row level security;

drop policy if exists "Connect profiles are visible to eligible students" on public.public_profiles;
create policy "Connect profiles are visible to eligible students"
  on public.public_profiles for select to authenticated
  using (public.connect_can_view_profile(id));

drop policy if exists "Students create their own Connect profile" on public.public_profiles;
create policy "Students create their own Connect profile"
  on public.public_profiles for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists "Students update their own Connect profile" on public.public_profiles;
create policy "Students update their own Connect profile"
  on public.public_profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Students read blocks they created" on public.blocked_users;
create policy "Students read blocks they created"
  on public.blocked_users for select to authenticated
  using (auth.uid() = blocker_id);

drop policy if exists "Students block other accounts" on public.blocked_users;
create policy "Students block other accounts"
  on public.blocked_users for insert to authenticated
  with check (auth.uid() = blocker_id and blocker_id <> blocked_user_id);

drop policy if exists "Students unblock accounts they blocked" on public.blocked_users;
create policy "Students unblock accounts they blocked"
  on public.blocked_users for delete to authenticated
  using (auth.uid() = blocker_id);

drop policy if exists "Students read their own connection requests" on public.connections;
create policy "Students read their own connection requests"
  on public.connections for select to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

drop policy if exists "Students send requests to discoverable profiles" on public.connections;
create policy "Students send requests to discoverable profiles"
  on public.connections for insert to authenticated
  with check (
    auth.uid() = requester_id
    and status = 'pending'
    and exists (
      select 1 from public.public_profiles p
      where p.id = addressee_id and p.is_discoverable
    )
    and not public.connect_users_blocked(requester_id, addressee_id)
  );

drop policy if exists "Recipients accept or decline pending requests" on public.connections;
create policy "Recipients accept or decline pending requests"
  on public.connections for update to authenticated
  using (auth.uid() = addressee_id and status = 'pending')
  with check (auth.uid() = addressee_id and status in ('accepted', 'declined'));

drop policy if exists "Participants remove their connection" on public.connections;
create policy "Participants remove their connection"
  on public.connections for delete to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

drop policy if exists "Connected students read private messages" on public.messages;
create policy "Connected students read private messages"
  on public.messages for select to authenticated
  using (
    (auth.uid() = sender_id or auth.uid() = recipient_id)
    and public.connect_can_message(sender_id, recipient_id)
  );

drop policy if exists "Accepted connections send private messages" on public.messages;
create policy "Accepted connections send private messages"
  on public.messages for insert to authenticated
  with check (
    auth.uid() = sender_id
    and char_length(btrim(content)) between 1 and 2000
    and public.connect_can_message(sender_id, recipient_id)
  );

drop policy if exists "Recipients mark private messages as read" on public.messages;
create policy "Recipients mark private messages as read"
  on public.messages for update to authenticated
  using (auth.uid() = recipient_id and public.connect_can_message(sender_id, recipient_id))
  with check (auth.uid() = recipient_id and public.connect_can_message(sender_id, recipient_id));

drop policy if exists "Students submit their own reports" on public.user_reports;
create policy "Students submit their own reports"
  on public.user_reports for insert to authenticated
  with check (
    auth.uid() = reporter_id
    and reporter_id <> reported_user_id
    and char_length(btrim(reason)) between 1 and 1000
  );

drop policy if exists "Students read reports they submitted" on public.user_reports;
create policy "Students read reports they submitted"
  on public.user_reports for select to authenticated
  using (auth.uid() = reporter_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'connect-avatars',
  'connect-avatars',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

drop policy if exists "Students view eligible Connect avatars" on storage.objects;
create policy "Students view eligible Connect avatars"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'connect-avatars'
    and exists (
      select 1
      from public.public_profiles p
      where p.id::text = (storage.foldername(name))[1]
    )
  );

drop policy if exists "Students upload their own Connect avatar" on storage.objects;
create policy "Students upload their own Connect avatar"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'connect-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Students update their own Connect avatar" on storage.objects;
create policy "Students update their own Connect avatar"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'connect-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'connect-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Students remove their own Connect avatar" on storage.objects;
create policy "Students remove their own Connect avatar"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'connect-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'messages'
     ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;
