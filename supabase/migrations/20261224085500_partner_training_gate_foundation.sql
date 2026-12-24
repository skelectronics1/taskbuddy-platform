-- Server-only completion metadata for the mandatory Partner training gate.
-- Training content, quiz parameters and certificate format remain Pending;
-- no Partner can pass this gate until the approved training workflow records completion.

create table if not exists public.partner_training_completions (
  id uuid primary key default gen_random_uuid(),
  partner_user_id uuid not null references public.partner_profiles(user_id) on delete cascade,
  training_version text not null check (length(btrim(training_version)) between 1 and 80),
  status text not null default 'in_progress'
    check (status in ('in_progress','passed','failed','revoked')),
  is_current boolean not null default true,
  completed_at timestamptz,
  quiz_passed_at timestamptz,
  certificate_issued_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint partner_training_pass_evidence_check check (
    status <> 'passed'
    or (completed_at is not null and quiz_passed_at is not null
        and certificate_issued_at is not null and revoked_at is null)
  )
);

create unique index if not exists partner_training_one_current_version_idx
  on public.partner_training_completions(partner_user_id)
  where is_current = true;

create index if not exists partner_training_status_current_idx
  on public.partner_training_completions(partner_user_id, is_current, status);

alter table public.partner_training_completions enable row level security;
revoke all on table public.partner_training_completions from public, anon, authenticated;
grant select, insert, update, delete on table public.partner_training_completions to service_role;

comment on table public.partner_training_completions is
  'Server-only evidence that a Partner completed the current mandatory training version, passed its quiz and received a certificate. No direct client access.';
comment on column public.partner_training_completions.training_version is
  'Version identifier for the approved published training content; exact content/version remains pending until Founder approval.';
comment on column public.partner_training_completions.is_current is
  'Only a current-version passed completion can authorize work; publishing a new version must retire prior current records.';

create or replace function private.require_partner_training_for_offer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if tg_op = 'INSERT' or (tg_op = 'UPDATE' and new.offer_status = 'accepted') then
    if not exists (
      select 1 from public.partner_training_completions t
      where t.partner_user_id = new.partner_user_id
        and t.is_current = true
        and t.status = 'passed'
        and t.completed_at is not null
        and t.quiz_passed_at is not null
        and t.certificate_issued_at is not null
        and t.revoked_at is null
    ) then
      raise exception using errcode='23514', message='PARTNER_TRAINING_NOT_PASSED';
    end if;
  end if;
  return new;
end;
$function$;

drop trigger if exists trg_require_partner_training_for_offer on public.booking_partner_offers;
create trigger trg_require_partner_training_for_offer
before insert or update of offer_status on public.booking_partner_offers
for each row execute function private.require_partner_training_for_offer();

create or replace function private.require_partner_training_for_booking_assignment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.partner_user_id is distinct from old.partner_user_id and new.partner_user_id is not null then
    if not exists (
      select 1 from public.partner_training_completions t
      where t.partner_user_id = new.partner_user_id
        and t.is_current = true
        and t.status = 'passed'
        and t.completed_at is not null
        and t.quiz_passed_at is not null
        and t.certificate_issued_at is not null
        and t.revoked_at is null
    ) then
      raise exception using errcode='23514', message='PARTNER_TRAINING_NOT_PASSED';
    end if;
  end if;
  return new;
end;
$function$;

drop trigger if exists trg_require_partner_training_for_booking_assignment on public.bookings;
create trigger trg_require_partner_training_for_booking_assignment
before update of partner_user_id on public.bookings
for each row execute function private.require_partner_training_for_booking_assignment();

revoke all on function private.require_partner_training_for_offer() from public, anon, authenticated;
revoke all on function private.require_partner_training_for_booking_assignment() from public, anon, authenticated;

comment on function private.require_partner_training_for_offer() is
  'Blocks direct or server-side Partner offer creation/status updates unless the Partner has current passed training and certificate evidence.';
comment on function private.require_partner_training_for_booking_assignment() is
  'Blocks booking assignment through any update path unless the Partner has current passed training and certificate evidence.';
