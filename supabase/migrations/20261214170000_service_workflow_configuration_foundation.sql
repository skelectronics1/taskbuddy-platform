-- Versioned, data-driven service workflow foundation.
-- This intentionally does not define or activate service-specific workflows.
-- Existing booking and service data remain unchanged.

alter table public.service_categories
  add column if not exists workflow_config jsonb not null default '{}'::jsonb,
  add column if not exists workflow_version integer not null default 1;

alter table public.service_categories
  drop constraint if exists service_categories_workflow_config_object,
  add constraint service_categories_workflow_config_object
    check (jsonb_typeof(workflow_config) = 'object'),
  drop constraint if exists service_categories_workflow_version_positive,
  add constraint service_categories_workflow_version_positive
    check (workflow_version >= 1);

alter table public.bookings
  add column if not exists service_workflow_version integer not null default 1,
  add column if not exists service_workflow_config_snapshot jsonb not null default '{}'::jsonb,
  add column if not exists service_form_data jsonb not null default '{}'::jsonb;

alter table public.bookings
  drop constraint if exists bookings_service_workflow_version_positive,
  add constraint bookings_service_workflow_version_positive
    check (service_workflow_version >= 1),
  drop constraint if exists bookings_service_workflow_snapshot_object,
  add constraint bookings_service_workflow_snapshot_object
    check (jsonb_typeof(service_workflow_config_snapshot) = 'object'),
  drop constraint if exists bookings_service_form_data_object,
  add constraint bookings_service_form_data_object
    check (jsonb_typeof(service_form_data) = 'object');

create or replace function private.taskbuddy_snapshot_service_workflow()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_config jsonb;
  v_version integer;
begin
  select sc.workflow_config, sc.workflow_version
    into v_config, v_version
  from public.service_categories sc
  where sc.id = new.service_category_id
    and sc.activation_status = 'active';

  if not found then
    raise exception 'SERVICE_NOT_AVAILABLE';
  end if;

  -- Never trust a client-supplied workflow definition or version.
  -- The active service configuration is copied from the database.
  new.service_workflow_config_snapshot := coalesce(v_config, '{}'::jsonb);
  new.service_workflow_version := greatest(coalesce(v_version, 1), 1);
  new.service_form_data := coalesce(new.service_form_data, '{}'::jsonb);

  return new;
end;
$function$;

drop trigger if exists bookings_snapshot_service_workflow on public.bookings;
create trigger bookings_snapshot_service_workflow
before insert on public.bookings
for each row
execute function private.taskbuddy_snapshot_service_workflow();

comment on column public.service_categories.workflow_config is
  'Versioned, data-driven workflow definition for this service. Keep empty until service-specific rules are approved.';
comment on column public.service_categories.workflow_version is
  'Increment when the service workflow configuration changes.';
comment on column public.bookings.service_workflow_config_snapshot is
  'Immutable-at-creation snapshot of the service workflow configuration used for this booking.';
comment on column public.bookings.service_workflow_version is
  'Service workflow version captured when this booking was created.';
comment on column public.bookings.service_form_data is
  'Structured customer-provided service data. Schema is defined by the service workflow configuration.';
