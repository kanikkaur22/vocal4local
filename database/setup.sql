-- Vocal4Local database. Paste this whole file into Supabase > SQL Editor and press Run, once.
-- It either all works or changes nothing.
begin;

-- ---------- tables ----------
create table public.profiles (           -- students and neighbors (private to each person)
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  role text not null check (role in ('student','neighbor')),
  name text not null check (char_length(name) between 1 and 40),
  school text check (char_length(school) <= 80),
  grade text check (char_length(grade) <= 30),
  skills text[] not null check (cardinality(skills) between 1 and 10),
  free text check (char_length(free) <= 80),
  primary key (user_id, role)
);
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 50),
  owner text not null check (char_length(owner) between 1 and 40),
  cat text not null check (char_length(cat) <= 40),
  hours text check (char_length(hours) <= 80),
  story text not null check (char_length(story) between 1 and 1500),
  line text check (char_length(line) <= 140),
  products jsonb not null default '[]' check (jsonb_typeof(products) = 'array' and pg_column_size(products) < 20000),
  photo text check (photo = '' or photo ~ '^https?://'),
  wall text not null default '#5F7F86' check (wall ~ '^#[0-9A-Fa-f]{6}$'),
  awning text not null default '#F7F3ED' check (awning ~ '^#[0-9A-Fa-f]{6}$'),
  item text not null default 'box' check (item ~ '^[a-z]{1,12}$'),
  roof text not null default 'flat' check (roof in ('flat','step','gable')),
  created_at timestamptz not null default now()
);
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  biz uuid not null references public.businesses on delete cascade,
  type text not null check (char_length(type) <= 30),
  title text not null check (char_length(title) between 1 and 70),
  text text check (char_length(text) <= 300),
  photo text check (photo = '' or photo ~ '^https?://'),
  created_at timestamptz not null default now()
);
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  biz uuid not null references public.businesses on delete cascade,
  title text not null check (char_length(title) between 1 and 50),
  detail text not null check (char_length(detail) <= 140),
  days int[] not null check (cardinality(days) between 1 and 7 and days <@ array[0,1,2,3,4,5,6]),
  "start" text not null check ("start" ~ '^\d\d:\d\d$'),
  "end" text not null check ("end" ~ '^\d\d:\d\d$'),
  created_at timestamptz not null default now()
);
create table public.requests (
  id uuid primary key default gen_random_uuid(),
  biz uuid not null references public.businesses on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  skill text not null check (char_length(skill) <= 30),
  "time" text not null check (char_length("time") <= 40),
  body text not null check (char_length(body) <= 500),
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.helps (              -- "I can help" (seen by the helper and that owner only)
  id uuid primary key default gen_random_uuid(),
  req uuid not null references public.requests on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  role text not null check (role in ('student','neighbor')),
  name text not null,
  skills text[] not null,
  note text not null check (char_length(note) <= 500),
  status text not null default 'waiting' check (status in ('waiting','accepted','declined')),
  reply text check (char_length(reply) <= 300),
  created_at timestamptz not null default now(),
  unique (req, user_id)
);
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  biz uuid not null references public.businesses on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  stars int not null check (stars between 1 and 5),
  text text not null check (char_length(text) between 1 and 600),
  created_at timestamptz not null default now()
);
create table public.checkins (           -- QR check-ins: anonymous, seen by that owner only
  id uuid primary key default gen_random_uuid(),
  offer uuid not null references public.offers on delete cascade,
  "isNew" boolean not null,
  source text not null check (char_length(source) <= 30),
  note text check (char_length(note) <= 400),
  created_at timestamptz not null default now()
);
create table public.reflections (        -- owner's own notes on an offer
  id uuid primary key default gen_random_uuid(),
  offer uuid not null references public.offers on delete cascade,
  worth text not null check (char_length(worth) <= 20),
  manage text not null check (char_length(manage) <= 20),
  change text check (char_length(change) <= 500),
  created_at timestamptz not null default now()
);
create table public.hours (              -- a student's own log
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  biz uuid references public.businesses on delete set null,
  "date" date not null,
  hrs numeric not null check (hrs > 0 and hrs <= 24),
  what text not null check (char_length(what) between 1 and 140),
  created_at timestamptz not null default now()
);
create index on public.businesses (owner_id);
create index on public.posts (biz);
create index on public.offers (biz);
create index on public.requests (biz);
create index on public.comments (biz);
create index on public.checkins (offer);
create index on public.reflections (offer);
create index on public.hours (user_id);
create index on public.helps (user_id);

-- ---------- helper functions ----------
create function public.owns_biz(b uuid) returns boolean language sql stable set search_path = '' as
$$ select exists (select 1 from public.businesses where id = b and owner_id = (select auth.uid())) $$;
create function public.owns_offer(o uuid) returns boolean language sql stable set search_path = '' as
$$ select exists (select 1 from public.offers f where f.id = o and public.owns_biz(f.biz)) $$;
create function public.owns_request(r uuid) returns boolean language sql stable set search_path = '' as
$$ select exists (select 1 from public.requests q where q.id = r and public.owns_biz(q.biz)) $$;

-- Everyone may see HOW MANY people offered to help, never who.
create function public.help_counts() returns table (req uuid, n bigint) language sql stable security definer set search_path = '' as
$$ select h.req, count(*) from public.helps h group by h.req $$;

-- An offer to help always carries the person's real sign-up details, not whatever a browser sends.
create function public.fill_help() returns trigger language plpgsql set search_path = '' as $$
declare p public.profiles;
begin
  select * into p from public.profiles where user_id = auth.uid() and role = new.role;
  if not found then raise exception 'Sign up first'; end if;
  new.user_id := auth.uid(); new.name := p.name; new.skills := p.skills; new.status := 'waiting'; new.reply := null;
  return new;
end $$;
create trigger fill_help before insert on public.helps for each row execute function public.fill_help();

-- ---------- who can do what ----------
alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.posts enable row level security;
alter table public.offers enable row level security;
alter table public.requests enable row level security;
alter table public.helps enable row level security;
alter table public.comments enable row level security;
alter table public.checkins enable row level security;
alter table public.reflections enable row level security;
alter table public.hours enable row level security;

revoke all on public.profiles, public.businesses, public.posts, public.offers, public.requests, public.helps,
  public.comments, public.checkins, public.reflections, public.hours from anon, authenticated;
grant select on public.businesses, public.posts, public.offers, public.requests, public.comments to anon, authenticated;
grant insert, update on public.businesses, public.requests, public.profiles to authenticated;
grant insert, delete on public.posts, public.offers, public.comments, public.hours to authenticated;
grant select on public.profiles, public.helps, public.checkins, public.reflections, public.hours to authenticated;
grant insert on public.helps, public.reflections to authenticated;
grant update (status, reply) on public.helps to authenticated;
grant insert on public.checkins to anon, authenticated;
revoke execute on function public.help_counts(), public.fill_help(), public.owns_biz(uuid), public.owns_offer(uuid), public.owns_request(uuid) from public;
grant execute on function public.help_counts(), public.owns_biz(uuid), public.owns_offer(uuid), public.owns_request(uuid) to anon, authenticated;
grant execute on function public.fill_help() to authenticated;

create policy "own profile" on public.profiles for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "anyone reads" on public.businesses for select to anon, authenticated using (true);
create policy "owner adds" on public.businesses for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "owner edits" on public.businesses for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy "anyone reads" on public.posts for select to anon, authenticated using (true);
create policy "owner adds" on public.posts for insert to authenticated with check (public.owns_biz(biz));
create policy "owner deletes" on public.posts for delete to authenticated using (public.owns_biz(biz));

create policy "anyone reads" on public.offers for select to anon, authenticated using (true);
create policy "owner adds" on public.offers for insert to authenticated with check (public.owns_biz(biz));
create policy "owner deletes" on public.offers for delete to authenticated using (public.owns_biz(biz));

create policy "anyone reads" on public.requests for select to anon, authenticated using (true);
create policy "owner adds" on public.requests for insert to authenticated with check (public.owns_biz(biz));
create policy "owner edits" on public.requests for update to authenticated using (public.owns_biz(biz)) with check (public.owns_biz(biz));

create policy "helper and owner read" on public.helps for select to authenticated using (user_id = (select auth.uid()) or public.owns_request(req));
create policy "helper offers" on public.helps for insert to authenticated with check (user_id = (select auth.uid()) and not public.owns_request(req)
  and exists (select 1 from public.requests q where q.id = req and not q.done));
create policy "owner answers" on public.helps for update to authenticated using (public.owns_request(req)) with check (public.owns_request(req));

create policy "anyone reads" on public.comments for select to anon, authenticated using (true);
create policy "signed-in people comment" on public.comments for insert to authenticated with check (user_id = (select auth.uid()) and not public.owns_biz(biz));
create policy "writer deletes" on public.comments for delete to authenticated using (user_id = (select auth.uid()));

create policy "anyone checks in" on public.checkins for insert to anon, authenticated with check (true);
create policy "owner reads" on public.checkins for select to authenticated using (public.owns_offer(offer));

create policy "owner reads" on public.reflections for select to authenticated using (public.owns_offer(offer));
create policy "owner adds" on public.reflections for insert to authenticated with check (public.owns_offer(offer));

create policy "own hours" on public.hours for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- photos ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('photos', 'photos', true, 2097152, array['image/jpeg']);
create policy "people upload to their own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
