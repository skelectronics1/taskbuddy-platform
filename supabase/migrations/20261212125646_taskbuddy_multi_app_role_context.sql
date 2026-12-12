create or replace function public.taskbuddy_app_role()
returns text
language sql
stable
set search_path = ''
as $function$
  select case
    when coalesce(auth.jwt() -> 'app_metadata' -> 'taskbuddy_roles', '[]'::jsonb)
      ? coalesce(auth.jwt() -> 'user_metadata' ->> 'taskbuddy_app', '')
    then auth.jwt() -> 'user_metadata' ->> 'taskbuddy_app'
    else coalesce(auth.jwt() -> 'app_metadata' ->> 'taskbuddy_role', '')
  end;
$function$;
