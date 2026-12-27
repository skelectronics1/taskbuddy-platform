-- CUS-092: Keep the internal booking primary key and customer-facing reference immutable.
-- Additive migration only. Review and apply through an approved Supabase migration workflow.
-- Existing unique indexes on bookings(id) and bookings(booking_number) remain authoritative.

create or replace function private.guard_booking_identity_immutable()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'BOOKING_INTERNAL_ID_IMMUTABLE'
      using errcode = '23514';
  end if;

  if new.booking_number is distinct from old.booking_number then
    raise exception 'BOOKING_REFERENCE_IMMUTABLE'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

revoke all on function private.guard_booking_identity_immutable() from public;
revoke all on function private.guard_booking_identity_immutable() from anon;
revoke all on function private.guard_booking_identity_immutable() from authenticated;

drop trigger if exists trg_guard_booking_identity_immutable on public.bookings;
create trigger trg_guard_booking_identity_immutable
before update of id, booking_number on public.bookings
for each row
execute function private.guard_booking_identity_immutable();

comment on function private.guard_booking_identity_immutable() is
  'CUS-092: prevents mutation of the immutable internal Booking ID and customer-facing Booking Reference.';
