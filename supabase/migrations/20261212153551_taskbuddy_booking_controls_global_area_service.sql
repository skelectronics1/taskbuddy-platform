create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.booking_control_settings (
 id smallint primary key default 1 check (id=1),
 global_enabled boolean not null default false,
 daily_limit integer null check (daily_limit is null or daily_limit>=0),
 updated_by uuid null references auth.users(id) on delete set null,
 updated_at timestamptz not null default now()
);
insert into public.booking_control_settings(id,global_enabled,daily_limit) values(1,false,null) on conflict(id) do nothing;
create table if not exists public.booking_area_controls (
 area_id uuid primary key references public.service_areas(id) on delete cascade,
 enabled boolean not null default false,
 daily_limit integer null check(daily_limit is null or daily_limit>=0),
 updated_by uuid null references auth.users(id) on delete set null,
 updated_at timestamptz not null default now()
);
create table if not exists public.booking_area_service_controls (
 area_id uuid not null references public.service_areas(id) on delete cascade,
 service_category_id uuid not null references public.service_categories(id) on delete cascade,
 enabled boolean not null default false,
 daily_limit integer null check(daily_limit is null or daily_limit>=0),
 updated_by uuid null references auth.users(id) on delete set null,
 updated_at timestamptz not null default now(),
 primary key(area_id,service_category_id)
);
alter table public.booking_control_settings enable row level security;
alter table public.booking_area_controls enable row level security;
alter table public.booking_area_service_controls enable row level security;
create policy "Booking controls readable by app roles" on public.booking_control_settings for select to authenticated using((select public.taskbuddy_app_role()) in('customer','partner','admin'));
create policy "Admins manage global booking controls" on public.booking_control_settings for all to authenticated using((select public.taskbuddy_app_role())='admin') with check((select public.taskbuddy_app_role())='admin');
create policy "Booking area controls readable by app roles" on public.booking_area_controls for select to authenticated using((select public.taskbuddy_app_role()) in('customer','partner','admin'));
create policy "Admins manage booking area controls" on public.booking_area_controls for all to authenticated using((select public.taskbuddy_app_role())='admin') with check((select public.taskbuddy_app_role())='admin');
create policy "Booking area service controls readable by app roles" on public.booking_area_service_controls for select to authenticated using((select public.taskbuddy_app_role()) in('customer','partner','admin'));
create policy "Admins manage booking area service controls" on public.booking_area_service_controls for all to authenticated using((select public.taskbuddy_app_role())='admin') with check((select public.taskbuddy_app_role())='admin');
grant select,insert,update,delete on public.booking_control_settings to authenticated;
grant select,insert,update,delete on public.booking_area_controls to authenticated;
grant select,insert,update,delete on public.booking_area_service_controls to authenticated;

create or replace function private.enforce_taskbuddy_booking_controls()
returns trigger language plpgsql security definer set search_path='' as $$
declare
 v_global public.booking_control_settings%rowtype;
 v_area public.service_areas%rowtype;
 v_area_control public.booking_area_controls%rowtype;
 v_service_control public.booking_area_service_controls%rowtype;
 v_limit integer;
 v_count bigint;
begin
 if (select public.taskbuddy_app_role())<>'customer' or auth.uid() is distinct from new.customer_user_id then
  raise exception using errcode='42501',message='Only the signed-in Customer can create a booking.';
 end if;
 perform pg_advisory_xact_lock(hashtext('taskbuddy-global-booking:'||new.requested_date::text));
 perform pg_advisory_xact_lock(hashtext('taskbuddy-area-booking:'||new.service_area_id::text||':'||new.requested_date::text));
 select * into v_global from public.booking_control_settings where id=1;
 if not found or not v_global.global_enabled then raise exception using errcode='23514',message='BOOKING_GLOBAL_DISABLED: New bookings are paused.'; end if;
 select * into v_area from public.service_areas where id=new.service_area_id;
 if not found or v_area.activation_status<>'active' then raise exception using errcode='23514',message='BOOKING_AREA_INACTIVE: Area is not active.'; end if;
 select * into v_area_control from public.booking_area_controls where area_id=new.service_area_id;
 if not found or not v_area_control.enabled then raise exception using errcode='23514',message='BOOKING_AREA_DISABLED: Area bookings are OFF.'; end if;
 if not exists(select 1 from public.service_categories c where c.id=new.service_category_id and c.activation_status='active') then raise exception using errcode='23514',message='BOOKING_SERVICE_INACTIVE: Service is not active.'; end if;
 select * into v_service_control from public.booking_area_service_controls where area_id=new.service_area_id and service_category_id=new.service_category_id;
 if not found or not v_service_control.enabled then raise exception using errcode='23514',message='BOOKING_SERVICE_AREA_DISABLED: Service is OFF in this area.'; end if;
 if v_global.daily_limit is not null then
  select count(*) into v_count from public.bookings where requested_date=new.requested_date and booking_status<>'cancelled';
  if v_count>=v_global.daily_limit then raise exception using errcode='23514',message='BOOKING_GLOBAL_LIMIT: Global daily limit reached.'; end if;
 end if;
 v_limit:=coalesce(v_area_control.daily_limit,v_area.daily_booking_limit);
 if v_limit<=0 then raise exception using errcode='23514',message='BOOKING_AREA_LIMIT_ZERO: Area daily limit is zero.'; end if;
 select count(*) into v_count from public.bookings where service_area_id=new.service_area_id and requested_date=new.requested_date and booking_status<>'cancelled';
 if v_count>=v_limit then raise exception using errcode='23514',message='BOOKING_AREA_LIMIT: Area daily limit reached.'; end if;
 if v_service_control.daily_limit is not null then
  select count(*) into v_count from public.bookings where service_area_id=new.service_area_id and service_category_id=new.service_category_id and requested_date=new.requested_date and booking_status<>'cancelled';
  if v_count>=v_service_control.daily_limit then raise exception using errcode='23514',message='BOOKING_SERVICE_LIMIT: Service daily limit reached.'; end if;
 end if;
 return new;
end $$;
revoke all on function private.enforce_taskbuddy_booking_controls() from public,anon,authenticated;
drop trigger if exists enforce_taskbuddy_booking_controls on public.bookings;
create trigger enforce_taskbuddy_booking_controls before insert on public.bookings for each row execute function private.enforce_taskbuddy_booking_controls();