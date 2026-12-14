-- Require the server-side booking-start OTP Edge Function for Partner work-start transitions.
-- service_role is used only by taskbuddy-booking-start after a successful hash/expiry/attempt check.
create or replace function private.require_booking_start_otp()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if coalesce(auth.jwt()->>'role','') = 'service_role' then
    return new;
  end if;

  if (select public.taskbuddy_app_role()) = 'partner'
     and old.partner_user_id = (select auth.uid())
     and old.booking_status = 'partner_en_route'
     and new.booking_status = 'in_progress' then
    raise exception using
      errcode = '42501',
      message = 'BOOKING_START_OTP_REQUIRED: Verify the Customer work-start code before starting this booking.';
  end if;

  return new;
end;
$function$;

drop trigger if exists enforce_booking_start_otp on public.bookings;
create trigger enforce_booking_start_otp
before update of booking_status on public.bookings
for each row execute function private.require_booking_start_otp();

revoke all on function private.require_booking_start_otp() from public, anon, authenticated;
grant execute on function private.require_booking_start_otp() to service_role;
