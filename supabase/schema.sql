-- Matrimony site database (Supabase / Postgres)
-- Paste this whole file into Supabase > SQL Editor > New query, then press Run.
-- It is safe to run on a new, empty project.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------
-- Site settings (one row). Everyone can read; only admins change.
-- ---------------------------------------------------------------
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  site_name text not null default 'Rishtanama',
  price_inr int not null default 200 check (price_inr >= 0),
  plan_days int not null default 0 check (plan_days >= 0), -- 0 = one-time, never expires
  paid_unlock boolean not null default false,  -- off: everything is free
  upi_id text not null default '',
  upi_name text not null default '',
  daily_limits_on boolean not null default true,
  daily_interest_limit int not null default 10 check (daily_interest_limit > 0),
  daily_contact_limit int not null default 10 check (daily_contact_limit > 0)
);
insert into public.settings (id) values (1) on conflict do nothing;
-- For a project made before the daily limits existed:
alter table public.settings add column if not exists daily_limits_on boolean not null default true;
alter table public.settings add column if not exists daily_interest_limit int not null default 10;
alter table public.settings add column if not exists daily_contact_limit int not null default 10;

-- ---------------------------------------------------------------
-- Admins, memberships and helper checks
-- ---------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users on delete cascade
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create table if not exists public.memberships (
  user_id uuid primary key references auth.users on delete cascade,
  paid_until timestamptz not null
);

create or replace function public.is_paid() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships
                 where user_id = auth.uid() and paid_until > now());
$$;

-- ---------------------------------------------------------------
-- Profiles: what members can browse (no phone numbers, no full name,
-- no exact birth date). Contact details live in public.contacts.
-- ---------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','hidden')),
  created_for text,
  display_name text not null,
  gender text check (gender in ('male','female')),
  birth_year int,
  height_cm int,
  religion text,
  community text,
  marital_status text,
  education text,
  college text,
  profession text,
  income text,
  city text,
  state text,
  native_place text,
  family text,
  about text,
  preferences text,
  has_photo boolean not null default false,
  verified boolean not null default false,
  consent_at timestamptz not null,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- For a project made before the college field existed:
alter table public.profiles add column if not exists college text;
-- Partner expectations (age range, height, marital status, education, places, community), used for the match percent.
alter table public.profiles add column if not exists partner jsonb;
-- Deen and family (all optional) and a short profile number shown as RN + (1000 + number).
alter table public.profiles add column if not exists maslak text;
alter table public.profiles add column if not exists namaz text;
alter table public.profiles add column if not exists hijab_beard text;
alter table public.profiles add column if not exists quran text;
alter table public.profiles add column if not exists mother_tongue text;
alter table public.profiles add column if not exists brothers text;
alter table public.profiles add column if not exists sisters text;
alter table public.profiles add column if not exists profile_no bigint generated always as identity;
create unique index if not exists profiles_profile_no_key on public.profiles (profile_no);

create table if not exists public.contacts (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  full_name text not null,
  dob date,
  phone text,
  whatsapp text,
  email text,
  guardian_name text,
  guardian_phone text
);

create table if not exists public.verifications (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  aadhaar_last4 text check (aadhaar_last4 ~ '^[0-9]{4}$'),
  has_file boolean not null default false,
  submitted_at timestamptz not null default now()
);

-- Has this person added a biodata (any status except not approved)?
create or replace function public.has_profile() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and status in ('pending','approved','hidden'));
$$;

-- ---------------------------------------------------------------
-- Safety: interests, blocks, reports and a log of opened numbers
-- ---------------------------------------------------------------
create table if not exists public.interests (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  unique (from_id, to_id),
  check (from_id <> to_id)
);
create table if not exists public.blocks (
  blocker uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  blocked uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked)
);
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  target uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (length(reason) between 3 and 500),
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);
create table if not exists public.contact_views (
  viewer uuid not null references public.profiles(id) on delete cascade,
  target uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (viewer, target)
);

create or replace function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks
                 where (blocker = a and blocked = b) or (blocker = b and blocked = a));
$$;

-- Can this person see the phone numbers and clear photo of profile pid?
-- Only when: their own profile is approved and verified, they have paid if paid unlock is on,
-- the other profile is approved, both sides said yes to an interest, and neither blocked the other.
create or replace function public.can_see_contact(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or pid = auth.uid() or (
    exists (select 1 from public.profiles where id = auth.uid() and status = 'approved' and verified)
    and (not (select paid_unlock from public.settings where id = 1) or public.is_paid())
    and exists (select 1 from public.profiles where id = pid and status = 'approved')
    and exists (select 1 from public.interests where status = 'accepted'
                and ((from_id = auth.uid() and to_id = pid) or (from_id = pid and to_id = auth.uid())))
    and not public.is_blocked(auth.uid(), pid));
$$;

-- Send an interest. If the other side already sent one, this accepts it.
create or replace function public.send_interest(other uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); lim int; back public.interests;
begin
  if not exists (select 1 from public.profiles where id = me and status = 'approved') then
    raise exception 'Your own profile needs to be approved before you send interests.'; end if;
  if not exists (select 1 from public.profiles where id = other and status = 'approved') or public.is_blocked(me, other) then
    raise exception 'You can''t send an interest to this profile.'; end if;
  select * into back from public.interests where from_id = other and to_id = me;
  if found then
    if back.status = 'pending' then update public.interests set status = 'accepted', answered_at = now() where id = back.id; end if;
    return;
  end if;
  if exists (select 1 from public.interests where from_id = me and to_id = other) then
    raise exception 'You already sent an interest.'; end if;
  select case when daily_limits_on then daily_interest_limit else null end into lim from public.settings where id = 1;
  if lim is not null and (select count(*) from public.interests where from_id = me and created_at > now() - interval '1 day') >= lim then
    raise exception 'This is one of the site''s safety rules: a member can send % interests a day. You can''t send more today. Please come back tomorrow.', lim; end if;
  insert into public.interests (from_id, to_id) values (me, other);
end $$;

create or replace function public.respond_interest(iid uuid, accept boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.interests set status = case when accept then 'accepted' else 'declined' end, answered_at = now()
   where id = iid and to_id = auth.uid() and status = 'pending';
  if not found then raise exception 'This interest is no longer waiting.'; end if;
end $$;

-- Read one profile's contact details. Checks the rules above, keeps a daily limit
-- of new numbers, and writes who opened whose number to contact_views.
create or replace function public.get_contact(other uuid) returns public.contacts
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); lim int; c public.contacts;
begin
  if not public.can_see_contact(other) then raise exception 'locked'; end if;
  if not public.is_admin() and other <> me then
    if not exists (select 1 from public.contact_views where viewer = me and target = other) then
      select case when daily_limits_on then daily_contact_limit else null end into lim from public.settings where id = 1;
      if lim is not null and (select count(*) from public.contact_views where viewer = me and viewed_at > now() - interval '1 day') >= lim then
        raise exception 'limit'; end if;
      insert into public.contact_views (viewer, target) values (me, other);
    end if;
  end if;
  select * into c from public.contacts where profile_id = other;
  return c;
end $$;

-- Phone numbers, emails and links are not allowed in the public profile text.
create or replace function public.has_contact_text(t text) returns boolean
language sql immutable as $$
  select coalesce(t, '') ~* '([0-9][[:space:]().+-]*){7,}|[a-z0-9._+-]+@[a-z0-9-]+\.[a-z.]+|https?://|www\.|wa\.me|t\.me|instagram\.com|fb\.com';
$$;

-- Any edit by the member sends the profile back for review.
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then
    new.updated_at := now();
    return new;
  end if;
  if public.has_contact_text(concat_ws(' ', new.display_name, new.community, new.education, new.college,
       new.profession, new.income, new.city, new.state, new.native_place, new.family, new.about, new.preferences,
       new.partner->>'places', new.partner->>'community', new.brothers, new.sisters)) then
    raise exception 'Please remove phone numbers, emails and links from your profile text.';
  end if;
  if tg_op = 'INSERT' then
    new.status := 'pending';
    new.admin_note := null;
    new.verified := false;
    new.created_at := now();
  else
    if new.status <> 'hidden' then new.status := 'pending'; end if;
    new.admin_note := old.admin_note;
    new.verified := old.verified;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before insert or update on public.profiles
  for each row execute function public.profiles_guard();

-- ---------------------------------------------------------------
-- Payments (UPI, confirmed by hand by the admin)
-- ---------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  amount_inr int not null default 0,
  plan_days int not null default 0,
  utr text not null,
  status text not null default 'pending'
    check (status in ('pending','confirmed','rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index if not exists payments_utr_key on public.payments (utr);

-- Price and plan length always come from settings, never from the browser.
create or replace function public.payments_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare s public.settings;
begin
  select * into s from public.settings where id = 1;
  new.user_id := auth.uid();
  new.amount_inr := s.price_inr;
  new.plan_days := s.plan_days;
  new.status := 'pending';
  new.decided_at := null;
  return new;
end $$;

drop trigger if exists payments_guard on public.payments;
create trigger payments_guard before insert on public.payments
  for each row when (not public.is_admin())
  execute function public.payments_guard();

create or replace function public.decide_payment(pid uuid, approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare p public.payments;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  select * into p from public.payments where id = pid for update;
  if p.id is null or p.status <> 'pending' then raise exception 'payment not pending'; end if;
  update public.payments
     set status = case when approve then 'confirmed' else 'rejected' end,
         decided_at = now()
   where id = pid;
  if approve then
    insert into public.memberships (user_id, paid_until)
    values (p.user_id, case when p.plan_days = 0 then 'infinity'::timestamptz
                            else now() + make_interval(days => p.plan_days) end)
    on conflict (user_id) do update
      set paid_until = case when p.plan_days = 0 then 'infinity'::timestamptz
                            else greatest(public.memberships.paid_until, now())
                                 + make_interval(days => p.plan_days) end;
  end if;
end $$;

-- ---------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------
alter table public.settings enable row level security;
alter table public.admins enable row level security;
alter table public.memberships enable row level security;
alter table public.profiles enable row level security;
alter table public.contacts enable row level security;
alter table public.payments enable row level security;
alter table public.verifications enable row level security;
alter table public.interests enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.contact_views enable row level security;

drop policy if exists settings_read on public.settings;
create policy settings_read on public.settings for select using (true);
drop policy if exists settings_write on public.settings;
create policy settings_write on public.settings for update using (public.is_admin());

drop policy if exists admins_read on public.admins;
create policy admins_read on public.admins for select
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists memberships_read on public.memberships;
create policy memberships_read on public.memberships for select
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select
  using ((status = 'approved' and public.has_profile() and not public.is_blocked(auth.uid(), id))
         or id = auth.uid() or public.is_admin()
         or exists (select 1 from public.interests i where (i.from_id = profiles.id and i.to_id = auth.uid())
                                                       or (i.to_id = profiles.id and i.from_id = auth.uid())));
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert
  with check (id = auth.uid());
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update
  using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_delete on public.profiles;
create policy profiles_delete on public.profiles for delete
  using (id = auth.uid() or public.is_admin());

drop policy if exists contacts_read on public.contacts;
create policy contacts_read on public.contacts for select
  using (profile_id = auth.uid() or public.is_admin());
-- Members read other contacts only through get_contact(), which checks the rules and the daily limit.
drop policy if exists contacts_insert on public.contacts;
create policy contacts_insert on public.contacts for insert
  with check (profile_id = auth.uid());
drop policy if exists contacts_update on public.contacts;
create policy contacts_update on public.contacts for update
  using (profile_id = auth.uid() or public.is_admin());
drop policy if exists contacts_delete on public.contacts;
create policy contacts_delete on public.contacts for delete
  using (profile_id = auth.uid() or public.is_admin());

drop policy if exists payments_read on public.payments;
create policy payments_read on public.payments for select
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists payments_insert on public.payments;
create policy payments_insert on public.payments for insert
  with check (auth.uid() is not null);
-- No update policy: only decide_payment() changes a payment.

drop policy if exists verif_read on public.verifications;
create policy verif_read on public.verifications for select
  using (profile_id = auth.uid() or public.is_admin());
drop policy if exists verif_insert on public.verifications;
create policy verif_insert on public.verifications for insert
  with check (profile_id = auth.uid());
drop policy if exists verif_update on public.verifications;
create policy verif_update on public.verifications for update
  using (profile_id = auth.uid() or public.is_admin());
drop policy if exists verif_delete on public.verifications;
create policy verif_delete on public.verifications for delete
  using (profile_id = auth.uid() or public.is_admin());

-- Shortlist: each member's own saved profiles. Only the member sees it.
create table if not exists public.shortlist (
  owner uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  target uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner, target),
  check (owner <> target)
);
alter table public.shortlist enable row level security;
drop policy if exists shortlist_read on public.shortlist;
create policy shortlist_read on public.shortlist for select using (owner = auth.uid());
drop policy if exists shortlist_insert on public.shortlist;
create policy shortlist_insert on public.shortlist for insert with check (owner = auth.uid() and public.has_profile());
drop policy if exists shortlist_delete on public.shortlist;
create policy shortlist_delete on public.shortlist for delete using (owner = auth.uid());

drop policy if exists interests_read on public.interests;
create policy interests_read on public.interests for select
  using (from_id = auth.uid() or to_id = auth.uid() or public.is_admin());
-- No insert or update policy: only send_interest() and respond_interest() change interests.

drop policy if exists blocks_read on public.blocks;
create policy blocks_read on public.blocks for select using (blocker = auth.uid() or public.is_admin());
drop policy if exists blocks_insert on public.blocks;
create policy blocks_insert on public.blocks for insert with check (blocker = auth.uid());
drop policy if exists blocks_delete on public.blocks;
create policy blocks_delete on public.blocks for delete using (blocker = auth.uid() or public.is_admin());

drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert
  with check (reporter = auth.uid() and public.has_profile() and target <> auth.uid());
drop policy if exists reports_read on public.reports;
create policy reports_read on public.reports for select using (public.is_admin());
drop policy if exists reports_update on public.reports;
create policy reports_update on public.reports for update using (public.is_admin());

drop policy if exists views_read on public.contact_views;
create policy views_read on public.contact_views for select using (public.is_admin());

-- The old all-or-nothing check is replaced by can_see_contact(pid).
drop policy if exists photos_clear_read on storage.objects;
drop function if exists public.can_see_contacts();

-- ---------------------------------------------------------------
-- Storage: three private buckets.
--   photos-blurred: anyone who has added a biodata sees approved profiles' blurred photo
--   photos-clear:   only a verified member matched by mutual interest, the owner and admins
--   aadhaar:        the member uploads; only the member and admins can open it; deleted once checked
-- Files are saved as <user id>/photo.jpg and <user id>/card.jpg
-- ---------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('photos-blurred', 'photos-blurred', false),
       ('photos-clear', 'photos-clear', false),
       ('aadhaar', 'aadhaar', false)
on conflict (id) do nothing;

drop policy if exists photos_owner_write on storage.objects;
create policy photos_owner_write on storage.objects for insert to authenticated
  with check (bucket_id in ('photos-blurred','photos-clear','aadhaar')
              and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists photos_owner_update on storage.objects;
create policy photos_owner_update on storage.objects for update to authenticated
  using (bucket_id in ('photos-blurred','photos-clear','aadhaar')
         and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists photos_owner_delete on storage.objects;
create policy photos_owner_delete on storage.objects for delete to authenticated
  using (bucket_id in ('photos-blurred','photos-clear','aadhaar')
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

drop policy if exists photos_blurred_read on storage.objects;
create policy photos_blurred_read on storage.objects for select to authenticated
  using (bucket_id = 'photos-blurred' and (
           (storage.foldername(name))[1] = auth.uid()::text
           or public.is_admin()
           or (public.has_profile() and exists (select 1 from public.profiles p
                      where p.id::text = (storage.foldername(name))[1]
                        and p.status = 'approved'))));

drop policy if exists photos_clear_read on storage.objects;
create policy photos_clear_read on storage.objects for select to authenticated
  using (bucket_id = 'photos-clear' and (
           (storage.foldername(name))[1] = auth.uid()::text
           or public.is_admin()
           or public.can_see_contact(((storage.foldername(name))[1])::uuid)));

-- The owner can read their own card too (needed to replace it).
drop policy if exists aadhaar_admin_read on storage.objects;
create policy aadhaar_admin_read on storage.objects for select to authenticated
  using (bucket_id = 'aadhaar' and (public.is_admin()
         or (storage.foldername(name))[1] = auth.uid()::text));

-- ---------------------------------------------------------------
-- After you sign up on your own site, make yourself the admin:
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'YOUR-EMAIL-HERE';
-- ---------------------------------------------------------------

-- ---------------------------------------------------------------
-- Lock down helper functions: nobody signed out can call them,
-- and the trigger functions can't be called directly at all.
-- ---------------------------------------------------------------
revoke execute on function public.can_see_contact(uuid), public.decide_payment(uuid, boolean), public.get_contact(uuid), public.has_profile(), public.is_admin(), public.is_blocked(uuid, uuid), public.is_paid(), public.payments_guard(), public.profiles_guard(), public.respond_interest(uuid, boolean), public.send_interest(uuid), public.has_contact_text(text) from public, anon;
revoke execute on function public.payments_guard(), public.profiles_guard() from authenticated;
grant execute on function public.can_see_contact(uuid), public.decide_payment(uuid, boolean), public.get_contact(uuid), public.has_profile(), public.is_admin(), public.is_blocked(uuid, uuid), public.is_paid(), public.respond_interest(uuid, boolean), public.send_interest(uuid), public.has_contact_text(text) to authenticated;

-- Suggestions box: members send, only the admin reads. Up to 5 a day per member.
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null default 'suggestion' check (kind in ('suggestion','feature','problem','other')),
  message text not null check (char_length(message) between 3 and 1000),
  status text not null default 'open' check (status in ('open','done')),
  created_at timestamptz not null default now()
);
create index if not exists feedback_user_time on public.feedback (user_id, created_at);
alter table public.feedback enable row level security;
create policy feedback_insert on public.feedback for insert to authenticated with check (user_id = auth.uid());
create policy feedback_admin_read on public.feedback for select to authenticated using (public.is_admin());
create policy feedback_admin_update on public.feedback for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy feedback_admin_delete on public.feedback for delete to authenticated using (public.is_admin());
create or replace function public.feedback_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    if (select count(*) from public.feedback where user_id = auth.uid() and created_at > now() - interval '1 day') >= 5 then
      raise exception 'You can send up to 5 suggestions a day. Please try again tomorrow.';
    end if;
    new.user_id := auth.uid(); new.status := 'open'; new.created_at := now();
  end if;
  return new;
end $$;
create trigger feedback_guard before insert on public.feedback for each row execute function public.feedback_guard();
revoke execute on function public.feedback_guard() from public, anon, authenticated;

-- Income privacy and caste no bar (Jan 1).
alter table public.profiles add column if not exists income_private boolean not null default false;
alter table public.profiles add column if not exists caste_no_bar boolean not null default false;
alter table public.contacts add column if not exists income text;

-- Phone and email verified flags (Jan 1). Only the admin can set them; profiles_guard keeps them for members.
alter table public.profiles add column if not exists email_verified boolean not null default false;
alter table public.profiles add column if not exists phone_verified boolean not null default false;
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then new.updated_at := now(); return new; end if;
  if public.has_contact_text(concat_ws(' ', new.display_name, new.community, new.education, new.college,
       new.profession, new.income, new.city, new.state, new.native_place, new.family, new.about, new.preferences,
       new.partner->>'places', new.partner->>'community', new.brothers, new.sisters)) then
    raise exception 'Please remove phone numbers, emails and links from your profile text.';
  end if;
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.admin_note := null; new.verified := false; new.created_at := now();
    new.email_verified := false; new.phone_verified := false;
  else
    if new.status <> 'hidden' then new.status := 'pending'; end if;
    new.admin_note := old.admin_note; new.verified := old.verified; new.created_at := old.created_at;
    new.email_verified := old.email_verified; new.phone_verified := old.phone_verified;
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.profiles_guard() from public, anon, authenticated;
