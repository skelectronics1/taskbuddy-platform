-- Booking-scoped mutual live location tracking (Rule 198).
-- Coordinates are accessible only through the authenticated Edge Function; no client table grants/policies.
create table if not exists public.booking_location_sessions (
  booking_id uuid primary key references public.bookings(id) on delete cascade,
  customer_consented_at timestamptz,
  partner_consented_at timestamptz,
  started_at timestamptz,
  ended_at timestamptz,
  end_reason text check (end_reason is null or end_reason in ('completed','cancelled','participant_stopped','booking_inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.booking_live_locations (
  booking_id uuid not null references public.bookings(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  participant_role text not null check (participant_role in ('customer','partner')),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  accuracy_m double precision check (accuracy_m is null or (accuracy_m >= 0 and accuracy_m <= 10000)),
  recorded_at timestamptz not null default now(),
  primary key (booking_id,user_id)
);
create index if not exists booking_live_locations_recorded_idx
  on public.booking_live_locations(booking_id,recorded_at desc);
alter table public.booking_location_sessions enable row level security;
alter table public.booking_live_locations enable row level security;
revoke all on public.booking_location_sessions,public.booking_live_locations from anon,authenticated;
grant all on public.booking_location_sessions,public.booking_live_locations to service_role;

create or replace function private.taskbuddy_stop_booking_location_tracking()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if new.booking_status in ('completed','cancelled') then
   update public.booking_location_sessions
      set ended_at=coalesce(ended_at,now()),
          end_reason=case when new.booking_status='completed' then 'completed' else 'cancelled' end,
          updated_at=now()
    where booking_id=new.id and ended_at is null;
   delete from public.booking_live_locations where booking_id=new.id;
 end if;
 return new;
end;
$$;
drop trigger if exists taskbuddy_stop_booking_location_tracking on public.bookings;
create trigger taskbuddy_stop_booking_location_tracking
after update of booking_status on public.bookings
for each row when (new.booking_status in ('completed','cancelled'))
execute function private.taskbuddy_stop_booking_location_tracking();

comment on table public.booking_location_sessions is
'Private Rule 198 mutual booking tracking consent/lifecycle. Read/write only through authenticated Edge Function using service role.';
comment on table public.booking_live_locations is
'Private latest participant coordinates for an active booking. Never grant direct client access; expired/stopped points are deleted.';

-- A replacement Partner must provide fresh consent; the Customer must reconfirm too.
create or replace function private.taskbuddy_reset_location_consent_on_reassignment()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if new.partner_user_id is distinct from old.partner_user_id
    and new.booking_status not in ('completed','cancelled') then
   update public.booking_location_sessions
      set customer_consented_at=null,partner_consented_at=null,started_at=null,
          ended_at=null,end_reason=null,updated_at=now()
    where booking_id=new.id;
   delete from public.booking_live_locations where booking_id=new.id;
 end if;
 return new;
end;
$$;
drop trigger if exists taskbuddy_reset_location_consent_on_reassignment on public.bookings;
create trigger taskbuddy_reset_location_consent_on_reassignment
 after update of partner_user_id on public.bookings
 for each row when (new.partner_user_id is distinct from old.partner_user_id)
 execute function private.taskbuddy_reset_location_consent_on_reassignment();
