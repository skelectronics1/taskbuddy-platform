create or replace function private.taskbuddy_bump_service_workflow_version()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if new.workflow_config is distinct from old.workflow_config then
    new.workflow_version := old.workflow_version + 1;
  else
    new.workflow_version := old.workflow_version;
  end if;
  return new;
end;
$function$;

drop trigger if exists service_categories_bump_workflow_version on public.service_categories;
create trigger service_categories_bump_workflow_version
before update on public.service_categories
for each row
execute function private.taskbuddy_bump_service_workflow_version();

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
  if tg_op = 'UPDATE' then
    if new.service_workflow_config_snapshot is distinct from old.service_workflow_config_snapshot
      or new.service_workflow_version is distinct from old.service_workflow_version then
      raise exception 'SERVICE_WORKFLOW_SNAPSHOT_IMMUTABLE';
    end if;
    return new;
  end if;

  select sc.workflow_config, sc.workflow_version
    into v_config, v_version
  from public.service_categories sc
  where sc.id = new.service_category_id
    and sc.activation_status = 'active';

  if not found then
    raise exception 'SERVICE_NOT_AVAILABLE';
  end if;

  new.service_workflow_config_snapshot := coalesce(v_config, '{}'::jsonb);
  new.service_workflow_version := greatest(coalesce(v_version, 1), 1);
  new.service_form_data := coalesce(new.service_form_data, '{}'::jsonb);
  return new;
end;
$function$;

drop trigger if exists bookings_guard_service_workflow_snapshot_update on public.bookings;
create trigger bookings_guard_service_workflow_snapshot_update
before update on public.bookings
for each row
execute function private.taskbuddy_snapshot_service_workflow();