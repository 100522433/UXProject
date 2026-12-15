-- Navi Wrocławska – Student Community & Social Interaction Migration
-- Run this AFTER supabase-schema.sql in your Supabase SQL Editor.

-- 1. Extend existing profiles table
alter table public.profiles
  add column if not exists avatar_url text,
  add column if not exists bio text,
  add column if not exists languages text[] default '{}',
  add column if not exists is_discoverable boolean default true,
  add column if not exists show_university boolean default true,
  add column if not exists show_interests boolean default true,
  add column if not exists show_languages boolean default true;

-- Allow authenticated students to view discoverable profiles (respecting privacy flags in app & RLS)
drop policy if exists "Users can view discoverable profiles" on public.profiles;
create policy "Users can view discoverable profiles"
  on public.profiles for select
  using (auth.uid() = id or is_discoverable = true);

-- 2. Blocking & Content Moderation
create table if not exists public.user_blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  unique(blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

alter table public.user_blocks enable row level security;

create policy "Users manage own blocks"
  on public.user_blocks for all
  using (auth.uid() = blocker_id)
  with check (auth.uid() = blocker_id);

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('post', 'comment', 'message', 'profile', 'group', 'meetup')),
  target_id uuid not null,
  reason text not null,
  status text default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at timestamptz default now()
);

alter table public.content_reports enable row level security;

create policy "Authenticated users can submit reports"
  on public.content_reports for insert
  with check (auth.uid() = reporter_id);

create policy "Users can view own submitted reports"
  on public.content_reports for select
  using (auth.uid() = reporter_id);

-- 3. Community Feed (Posts, Likes, Comments, Bookmarks)
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('question', 'recommendation', 'activity', 'discussion')),
  content text not null,
  image_url text,
  attached_place_id text,
  attached_place_name text,
  attached_place_type text,
  is_hidden boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_community_posts_created on public.community_posts(created_at desc);
create index if not exists idx_community_posts_category on public.community_posts(category);

alter table public.community_posts enable row level security;

create policy "Visible posts readable when not blocked"
  on public.community_posts for select
  using (
    is_hidden = false
    and not exists (
      select 1 from public.user_blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = user_id)
         or (b.blocker_id = user_id and b.blocked_id = auth.uid())
    )
  );

create policy "Authenticated users create own posts"
  on public.community_posts for insert
  with check (auth.uid() = user_id);

create policy "Authors update own posts"
  on public.community_posts for update
  using (auth.uid() = user_id);

create policy "Authors delete own posts"
  on public.community_posts for delete
  using (auth.uid() = user_id);

create table if not exists public.community_post_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  unique(post_id, user_id)
);

alter table public.community_post_likes enable row level security;

create policy "Likes readable by authenticated"
  on public.community_post_likes for select using (true);

create policy "Users manage own likes"
  on public.community_post_likes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.community_post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  created_at timestamptz default now()
);

create index if not exists idx_post_comments_post on public.community_post_comments(post_id, created_at asc);

alter table public.community_post_comments enable row level security;

create policy "Comments readable when not blocked"
  on public.community_post_comments for select
  using (
    not exists (
      select 1 from public.user_blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = user_id)
         or (b.blocker_id = user_id and b.blocked_id = auth.uid())
    )
  );

create policy "Users insert own comments"
  on public.community_post_comments for insert
  with check (auth.uid() = user_id);

create policy "Users delete own comments"
  on public.community_post_comments for delete
  using (auth.uid() = user_id);

create table if not exists public.community_post_bookmarks (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  unique(post_id, user_id)
);

alter table public.community_post_bookmarks enable row level security;

create policy "Users manage own bookmarks"
  on public.community_post_bookmarks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Student Connections
create table if not exists public.student_connections (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(requester_id, addressee_id),
  check (requester_id <> addressee_id)
);

create index if not exists idx_connections_users on public.student_connections(requester_id, addressee_id, status);

alter table public.student_connections enable row level security;

create policy "Users view own connections"
  on public.student_connections for select
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

create policy "Users send connection requests"
  on public.student_connections for insert
  with check (
    auth.uid() = requester_id
    and not exists (
      select 1 from public.user_blocks b
      where (b.blocker_id = requester_id and b.blocked_id = addressee_id)
         or (b.blocker_id = addressee_id and b.blocked_id = requester_id)
    )
  );

create policy "Addressee updates connection status"
  on public.student_connections for update
  using (auth.uid() = addressee_id or auth.uid() = requester_id);

create policy "Participants remove connection"
  on public.student_connections for delete
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

-- 5. Private Real-Time Messaging (Only between accepted connections)
create table if not exists public.community_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  read_at timestamptz,
  created_at timestamptz default now(),
  check (sender_id <> recipient_id)
);

create index if not exists idx_messages_pair on public.community_messages(sender_id, recipient_id, created_at asc);

alter table public.community_messages enable row level security;

create policy "Users read own messages"
  on public.community_messages for select
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

create policy "Connected users send messages"
  on public.community_messages for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.student_connections c
      where c.status = 'accepted'
        and (
          (c.requester_id = sender_id and c.addressee_id = recipient_id)
          or (c.requester_id = recipient_id and c.addressee_id = sender_id)
        )
    )
    and not exists (
      select 1 from public.user_blocks b
      where (b.blocker_id = sender_id and b.blocked_id = recipient_id)
         or (b.blocker_id = recipient_id and b.blocked_id = sender_id)
    )
  );

create policy "Recipients mark messages read"
  on public.community_messages for update
  using (auth.uid() = recipient_id);

-- 6. Student Groups
create table if not exists public.student_groups (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null check (category in ('sports', 'academics', 'international', 'food', 'technology', 'social')),
  description text not null,
  cover_url text,
  created_at timestamptz default now()
);

alter table public.student_groups enable row level security;

create policy "Groups viewable by everyone"
  on public.student_groups for select using (true);

create policy "Authenticated users create groups"
  on public.student_groups for insert
  with check (auth.uid() = creator_id);

create policy "Creators update or delete own groups"
  on public.student_groups for update using (auth.uid() = creator_id);

create table if not exists public.student_group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.student_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz default now(),
  unique(group_id, user_id)
);

alter table public.student_group_members enable row level security;

create policy "Group members viewable"
  on public.student_group_members for select using (true);

create policy "Users join or leave groups"
  on public.student_group_members for insert with check (auth.uid() = user_id);

create policy "Users leave groups"
  on public.student_group_members for delete using (auth.uid() = user_id);

create table if not exists public.student_group_posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.student_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  created_at timestamptz default now()
);

alter table public.student_group_posts enable row level security;

create policy "Group members view discussions"
  on public.student_group_posts for select
  using (
    exists (
      select 1 from public.student_group_members m
      where m.group_id = student_group_posts.group_id and m.user_id = auth.uid()
    )
  );

create policy "Group members post discussions"
  on public.student_group_posts for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.student_group_members m
      where m.group_id = student_group_posts.group_id and m.user_id = auth.uid()
    )
  );

-- 7. Student Events & Meetups
create table if not exists public.student_meetups (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null,
  category text not null check (category in ('sports', 'food', 'study', 'culture', 'nightlife', 'social')),
  location_name text not null,
  location_address text not null,
  event_date date not null,
  event_time text not null,
  participant_limit integer default 20 check (participant_limit > 0),
  estimated_cost_pln integer default 0 check (estimated_cost_pln >= 0),
  created_at timestamptz default now()
);

alter table public.student_meetups enable row level security;

create policy "Meetups viewable by everyone"
  on public.student_meetups for select using (true);

create policy "Authenticated users create meetups"
  on public.student_meetups for insert with check (auth.uid() = creator_id);

create policy "Creators delete own meetups"
  on public.student_meetups for delete using (auth.uid() = creator_id);

create table if not exists public.student_meetup_participants (
  id uuid primary key default gen_random_uuid(),
  meetup_id uuid not null references public.student_meetups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz default now(),
  unique(meetup_id, user_id)
);

alter table public.student_meetup_participants enable row level security;

create policy "Meetup participants viewable"
  on public.student_meetup_participants for select using (true);

create policy "Users join meetups"
  on public.student_meetup_participants for insert with check (auth.uid() = user_id);

create policy "Users leave meetups"
  on public.student_meetup_participants for delete using (auth.uid() = user_id);

-- 8. Notifications
create table if not exists public.community_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  type text not null check (type in ('connection_request', 'connection_accepted', 'message', 'comment', 'like', 'meetup_update')),
  reference_id text,
  message text not null,
  is_read boolean default false,
  created_at timestamptz default now()
);

create index if not exists idx_notifications_recipient on public.community_notifications(recipient_id, created_at desc);

alter table public.community_notifications enable row level security;

create policy "Users view own notifications"
  on public.community_notifications for select using (auth.uid() = recipient_id);

create policy "Authenticated users create notifications"
  on public.community_notifications for insert with check (auth.uid() = actor_id);

create policy "Users mark own notifications read"
  on public.community_notifications for update using (auth.uid() = recipient_id);

-- 9. Storage Bucket for Community Photos & Avatars
insert into storage.buckets (id, name, public)
values ('community-media', 'community-media', true)
on conflict (id) do nothing;

create policy "Public read community media"
  on storage.objects for select
  using (bucket_id = 'community-media');

create policy "Authenticated upload own community media"
  on storage.objects for insert
  with check (bucket_id = 'community-media' and auth.role() = 'authenticated');

-- 10. Enable Realtime for Private Messaging & Notifications
alter publication supabase_realtime add table public.community_messages;
alter publication supabase_realtime add table public.community_notifications;
