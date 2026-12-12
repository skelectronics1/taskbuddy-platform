alter table public.bookings add column if not exists required_skill_name text;
do $$
begin
 if not exists(select 1 from pg_constraint where conrelid='public.bookings'::regclass and conname='bookings_required_skill_name_valid') then
  alter table public.bookings add constraint bookings_required_skill_name_valid
   check (required_skill_name is null or (length(btrim(required_skill_name)) between 1 and 120));
 end if;
end $$;

create index if not exists partner_skill_documents_approved_name_idx
 on public.partner_skill_documents (lower(btrim(skill_name)))
 where status='approved';

create or replace function private.guard_booking_required_skill_changes()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
 if coalesce(auth.jwt()->>'role','')='service_role' then return new; end if;
 if (select public.taskbuddy_app_role())='admin' then return new; end if;
 if new.required_skill_name is distinct from old.required_skill_name then
  raise exception 'Only Founder Admin may change the required specialist skill after a booking is created.';
 end if;
 return new;
end;
$function$;

revoke all on function private.guard_booking_required_skill_changes() from public, anon, authenticated;
drop trigger if exists guard_booking_required_skill_changes on public.bookings;
create trigger guard_booking_required_skill_changes
before update of required_skill_name on public.bookings
for each row execute function private.guard_booking_required_skill_changes();
