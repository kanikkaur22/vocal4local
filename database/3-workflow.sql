-- Vocal4Local: project steps. Run once, after 2-review.sql.
-- request sent > team review > match > complete > feedback
begin;

alter table public.requests
  add column stage text not null default 'review' check (stage in ('review','declined','open','matched','done','closed')),
  add column team_note text check (char_length(team_note) <= 300);

-- Requests that already exist keep their place.
update public.requests r set stage = case when r.done then 'done'
  when exists (select 1 from public.helps h where h.req = r.id and h.status = 'accepted') then 'matched' else 'open' end;

create table public.feedback (           -- the owner's feedback; seen by that owner, the matched helper and reviewers
  id uuid primary key default gen_random_uuid(),
  req uuid not null unique references public.requests on delete cascade,
  stars int not null check (stars between 1 and 5),
  well text not null check (char_length(well) between 1 and 600),
  better text check (char_length(better) <= 600),
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
grant select, insert on public.feedback to authenticated;

create function public.i_offered(r uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.helps where req = r and user_id = (select auth.uid())) $$;
create function public.i_helped(r uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.helps where req = r and user_id = (select auth.uid()) and status = 'accepted') $$;
create function public.has_match(r uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.helps where req = r and status = 'accepted') $$;

-- Nobody can skip a step.
create function public.guard_request() returns trigger language plpgsql set search_path = '' as $$
declare owner boolean; team boolean; edited boolean;
begin
  if auth.uid() is null then new.done := new.stage = 'done'; return new; end if;
  if tg_op = 'INSERT' then new.stage := 'review'; new.team_note := null; new.done := false; return new; end if;
  owner := public.owns_biz(old.biz); team := public.is_admin();
  if new.id <> old.id or new.biz <> old.biz then raise exception 'That cannot be changed'; end if;
  if not team then new.team_note := old.team_note; end if;
  edited := (new.title, new.skill, new."time", new.body) is distinct from (old.title, old.skill, old."time", old.body);
  if edited then
    if not owner or old.stage not in ('review','declined') then raise exception 'This request can no longer be edited'; end if;
    new.stage := 'review'; new.team_note := null;
  elsif new.stage <> old.stage and not coalesce(
       (team and old.stage = 'review' and new.stage in ('open','declined'))
    or (team and old.stage = 'open' and new.stage = 'declined')
    or (owner and old.stage in ('review','declined','open') and new.stage = 'closed')
    or (old.stage = 'open' and new.stage = 'matched' and public.has_match(old.id))
    or (old.stage = 'matched' and new.stage = 'open' and not public.has_match(old.id))
    or (old.stage = 'matched' and new.stage = 'done'), false) then
    raise exception 'That step is not available now';
  end if;
  new.done := new.stage = 'done';
  return new;
end $$;
create trigger guard_request before insert or update on public.requests for each row execute function public.guard_request();

-- Saying yes makes the match. Undoing the only match puts the request back on the board.
create function public.guard_help() returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null or new.status = old.status then return new; end if;
  if not exists (select 1 from public.requests where id = old.req and stage in ('open','matched'))
    or not ((old.status = 'waiting') or (old.status = 'accepted' and new.status = 'declined')) then
    raise exception 'That step is not available now';
  end if;
  return new;
end $$;
create trigger guard_help before update on public.helps for each row execute function public.guard_help();

create function public.sync_match() returns trigger language plpgsql set search_path = '' as $$
begin
  if public.has_match(new.req) then update public.requests set stage = 'matched' where id = new.req and stage = 'open';
  else update public.requests set stage = 'open' where id = new.req and stage = 'matched'; end if;
  return null;
end $$;
create trigger sync_match after update of status on public.helps for each row execute function public.sync_match();

revoke execute on function public.i_offered(uuid), public.i_helped(uuid), public.has_match(uuid), public.guard_request(), public.guard_help(), public.sync_match() from public, anon, authenticated;
grant execute on function public.i_offered(uuid) to anon, authenticated;
grant execute on function public.i_helped(uuid), public.has_match(uuid), public.guard_request(), public.guard_help(), public.sync_match() to authenticated;

-- Who can see and do what.
drop policy "with visible shop" on public.requests;
create policy "approved requests are public" on public.requests for select to anon, authenticated
  using (public.can_see_biz(biz) and (stage in ('open','matched','done') or public.owns_biz(biz) or (select public.is_admin()) or public.i_offered(id)));
create policy "reviewer decides" on public.requests for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy "helper offers" on public.helps;
create policy "helper offers" on public.helps for insert to authenticated with check (user_id = (select auth.uid()) and not public.owns_request(req)
  and exists (select 1 from public.requests q where q.id = req and q.stage = 'open'));
create policy "reviewer reads" on public.helps for select to authenticated using ((select public.is_admin()));
create policy "reviewer matches" on public.helps for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "owner, helper and reviewer read" on public.feedback for select to authenticated
  using (public.owns_request(req) or public.i_helped(req) or (select public.is_admin()));
create policy "owner gives feedback" on public.feedback for insert to authenticated
  with check (public.owns_request(req) and exists (select 1 from public.requests q where q.id = req and q.stage = 'done'));

commit;
