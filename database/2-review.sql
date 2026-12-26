-- Vocal4Local: review step. Run once, after setup.sql.
-- New shops stay hidden until a reviewer approves them.
begin;

create table public.admins (             -- reviewers; only changed from the Supabase dashboard
  user_id uuid primary key references auth.users on delete cascade
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = (select auth.uid())) $$;

alter table public.businesses
  add column status text not null default 'pending' check (status in ('pending','approved','declined')),
  add column review_note text check (char_length(review_note) <= 300);

create table public.review_info (        -- how to check a shop is real; never public
  biz uuid primary key references public.businesses on delete cascade,
  proof text not null check (char_length(proof) between 1 and 300)
);
alter table public.review_info enable row level security;
revoke all on public.review_info from anon, authenticated;
grant select, insert, update on public.review_info to authenticated;
create policy "owner's own" on public.review_info for all to authenticated using (public.owns_biz(biz)) with check (public.owns_biz(biz));

-- Owners can't approve themselves. Editing a declined shop sends it back for review.
create function public.guard_review() returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then new.status := 'pending'; new.review_note := null;
  else
    new.review_note := old.review_note;
    new.status := case when old.status = 'declined' then 'pending' else old.status end;
  end if;
  return new;
end $$;
create trigger guard_review before insert or update on public.businesses for each row execute function public.guard_review();

-- What reviewers see: each shop's proof and the owner's login email.
create function public.review_list() returns table (biz uuid, proof text, email text) language sql stable security definer set search_path = '' as
$$ select b.id, r.proof, u.email::text from public.businesses b join auth.users u on u.id = b.owner_id
   left join public.review_info r on r.biz = b.id where public.is_admin() $$;

revoke execute on function public.is_admin(), public.guard_review(), public.review_list() from public, anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.guard_review(), public.review_list() to authenticated;

-- Only approved shops, and what they post, are public.
drop policy "anyone reads" on public.businesses;
create policy "approved are public" on public.businesses for select to anon, authenticated
  using (status = 'approved' or owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "reviewer decides" on public.businesses for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create function public.can_see_biz(b uuid) returns boolean language sql stable set search_path = '' as
$$ select exists (select 1 from public.businesses where id = b) $$;
revoke execute on function public.can_see_biz(uuid) from public;
grant execute on function public.can_see_biz(uuid) to anon, authenticated;

drop policy "anyone reads" on public.posts;
drop policy "anyone reads" on public.offers;
drop policy "anyone reads" on public.requests;
drop policy "anyone reads" on public.comments;
create policy "with visible shop" on public.posts for select to anon, authenticated using (public.can_see_biz(biz));
create policy "with visible shop" on public.offers for select to anon, authenticated using (public.can_see_biz(biz));
create policy "with visible shop" on public.requests for select to anon, authenticated using (public.can_see_biz(biz));
create policy "with visible shop" on public.comments for select to anon, authenticated using (public.can_see_biz(biz));

drop policy "signed-in people comment" on public.comments;
create policy "signed-in people comment" on public.comments for insert to authenticated
  with check (user_id = (select auth.uid()) and public.can_see_biz(biz) and not public.owns_biz(biz));
drop policy "anyone checks in" on public.checkins;
create policy "anyone checks in" on public.checkins for insert to anon, authenticated
  with check (exists (select 1 from public.offers o where o.id = offer));

commit;
