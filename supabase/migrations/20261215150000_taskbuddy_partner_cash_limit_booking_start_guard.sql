-- Enforce Partner Cash Credit availability at the actual work-start transition.
-- Offer listing and offer acceptance are guarded separately; this closes direct/status-RPC bypasses.
create or replace function private.guard_partner_cash_limit_booking_start()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_enabled boolean;
  v_limit public.taskbuddy_partner_cash_limits%rowtype;
  v_actor uuid := auth.uid();
begin
  if coalesce(auth.jwt()->>'role','') = 'service_role' then
    return new;
  end if;

  if (select public.taskbuddy_app_role()) <> 'partner'
     or old.booking_status <> 'partner_en_route'
     or new.booking_status <> 'in_progress' then
    return new;
  end if;

  if v_actor is null or old.partner_user_id <> v_actor or new.partner_user_id <> v_actor then
    raise exception using errcode='42501', message='PARTNER_BOOKING_START_FORBIDDEN';
  end if;

  select enabled into v_enabled
    from public.taskbuddy_feature_controls
   where feature_key='partner_cash_limit_enforcement';

  if v_enabled is distinct from true then
    return new;
  end if;

  select * into v_limit
    from public.taskbuddy_partner_cash_limits
   where partner_user_id=v_actor
   for update;

  if not found
     or v_limit.limit_status <> 'active'
     or coalesce(v_limit.available_cash_limit_paise,0) <= 0 then
    raise exception using errcode='42501',
      message=coalesce(v_limit.block_reason,'PARTNER_CASH_LIMIT_EXHAUSTED: Refill or contact TaskBuddy Admin before starting new work.');
  end if;

  return new;
end;
$function$;

revoke all on function private.guard_partner_cash_limit_booking_start() from public, anon, authenticated;

drop trigger if exists trg_partner_cash_limit_booking_start on public.bookings;
create trigger trg_partner_cash_limit_booking_start
before update of booking_status on public.bookings
for each row
execute function private.guard_partner_cash_limit_booking_start();
