-- Additive extension of the existing Founder approval record.
-- This migration is intentionally not applied to the connected Production project.
begin;

alter table public.taskbuddy_founder_approvals
  add column if not exists approval_category text not null default 'platform',
  add column if not exists approval_type text not null default 'general',
  add column if not exists assigned_to uuid references auth.users(id),
  add column if not exists linked_records jsonb not null default '[]'::jsonb;

alter table public.taskbuddy_founder_approvals
  drop constraint if exists taskbuddy_founder_approvals_status_check;
alter table public.taskbuddy_founder_approvals
  add constraint taskbuddy_founder_approvals_status_check
  check (status in ('pending','under_review','approved','rejected','on_hold','completed','cancelled'));

alter table public.taskbuddy_founder_approvals
  drop constraint if exists taskbuddy_founder_approvals_category_check;
alter table public.taskbuddy_founder_approvals
  add constraint taskbuddy_founder_approvals_category_check
  check (approval_category in ('customer','partner','platform'));

alter table public.taskbuddy_founder_approvals
  drop constraint if exists taskbuddy_founder_approvals_type_check;
alter table public.taskbuddy_founder_approvals
  add constraint taskbuddy_founder_approvals_type_check
  check (char_length(approval_type) between 2 and 80
    and lower(approval_type) not in ('kyc','skills','skill','identity','personal_kyc','compliance_kyc','skill_verification'));

alter table public.taskbuddy_founder_approvals
  drop constraint if exists taskbuddy_founder_approvals_linked_records_check;
alter table public.taskbuddy_founder_approvals
  add constraint taskbuddy_founder_approvals_linked_records_check
  check (jsonb_typeof(linked_records) = 'array');

-- Prevent authenticated clients from bypassing the atomic RPC/audit path.
drop policy if exists "taskbuddy approvals admin insert" on public.taskbuddy_founder_approvals;
drop policy if exists "taskbuddy approvals admin update" on public.taskbuddy_founder_approvals;
revoke insert, update, delete on public.taskbuddy_founder_approvals from anon, authenticated;

create index if not exists taskbuddy_founder_approvals_archive_cursor_idx
  on public.taskbuddy_founder_approvals (created_at desc, id desc);

create index if not exists taskbuddy_founder_approvals_category_status_created_idx
  on public.taskbuddy_founder_approvals (approval_category, status, created_at desc);
create index if not exists taskbuddy_founder_approvals_assigned_status_idx
  on public.taskbuddy_founder_approvals (assigned_to, status, created_at desc)
  where assigned_to is not null;
create index if not exists taskbuddy_founder_approvals_target_idx
  on public.taskbuddy_founder_approvals (target_type, target_id)
  where target_type is not null and target_id is not null;

create or replace function public.taskbuddy_admin_create_approval(
  p_action_key text,
  p_title text,
  p_details text,
  p_approval_category text default 'platform',
  p_approval_type text default 'general',
  p_target_type text default null,
  p_target_id text default null,
  p_proposed_payload jsonb default '{}'::jsonb,
  p_linked_records jsonb default '[]'::jsonb,
  p_assigned_to uuid default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.taskbuddy_founder_approvals%rowtype;
begin
  if v_actor is null or coalesce(auth.jwt()->'app_metadata'->>'taskbuddy_role','') <> 'admin' then
    raise exception 'Founder Admin authorization required' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_action_key,''))) not between 2 and 100
     or length(trim(coalesce(p_title,''))) not between 3 and 160
     or length(trim(coalesce(p_details,''))) not between 3 and 2000 then
    raise exception 'Invalid approval request fields' using errcode = '22023';
  end if;
  if p_approval_category not in ('customer','partner','platform')
     or length(trim(coalesce(p_approval_type,''))) not between 2 and 80
     or jsonb_typeof(coalesce(p_linked_records,'[]'::jsonb)) <> 'array'
     or jsonb_typeof(coalesce(p_proposed_payload,'{}'::jsonb)) <> 'object' then
    raise exception 'Invalid approval category, type or linked data' using errcode = '22023';
  end if;
  insert into public.taskbuddy_founder_approvals(
    action_key,title,details,target_type,target_id,proposed_payload,
    approval_category,approval_type,linked_records,assigned_to,requested_by
  ) values (
    trim(p_action_key),trim(p_title),trim(p_details),nullif(trim(coalesce(p_target_type,'')),''),
    nullif(trim(coalesce(p_target_id,'')),''),coalesce(p_proposed_payload,'{}'::jsonb),
    p_approval_category,trim(p_approval_type),coalesce(p_linked_records,'[]'::jsonb),p_assigned_to,v_actor
  ) returning * into v_row;

  insert into public.admin_audit_log(actor_user_id,action,target_type,target_id,before_state,after_state)
  values (v_actor,'founder_approval_created','founder_approval',v_row.id::text,'{}'::jsonb,
    jsonb_build_object('action_key',v_row.action_key,'approval_category',v_row.approval_category,
      'approval_type',v_row.approval_type,'status',v_row.status,'target_type',v_row.target_type,
      'target_id',v_row.target_id));
  return to_jsonb(v_row);
end;
$$;

create or replace function public.taskbuddy_admin_transition_approval(
  p_approval_id uuid,
  p_next_status text,
  p_decision_note text default null
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_before public.taskbuddy_founder_approvals%rowtype;
  v_after public.taskbuddy_founder_approvals%rowtype;
  v_note text := nullif(left(trim(coalesce(p_decision_note,'')),500),'');
  v_allowed boolean := false;
begin
  if v_actor is null or coalesce(auth.jwt()->'app_metadata'->>'taskbuddy_role','') <> 'admin' then
    raise exception 'Founder Admin authorization required' using errcode = '42501';
  end if;
  if p_next_status not in ('under_review','approved','rejected','on_hold','cancelled') then
    raise exception 'Invalid approval transition target' using errcode = '22023';
  end if;
  if p_next_status = 'rejected' and v_note is null then
    raise exception 'A rejection reason is required' using errcode = '22023';
  end if;

  select * into v_before
  from public.taskbuddy_founder_approvals
  where id = p_approval_id
  for update;
  if not found then raise exception 'Approval request not found' using errcode = 'P0002'; end if;

  v_allowed := case
    when v_before.status = 'pending' then p_next_status in ('under_review','approved','rejected','on_hold','cancelled')
    when v_before.status = 'under_review' then p_next_status in ('approved','rejected','on_hold','cancelled')
    when v_before.status = 'on_hold' then p_next_status in ('under_review','rejected','cancelled')
    else false
  end;
  if not v_allowed then
    raise exception 'Invalid or stale approval state transition: % -> %',v_before.status,p_next_status using errcode = '40001';
  end if;

  update public.taskbuddy_founder_approvals
  set status=p_next_status,decided_by=case when p_next_status in ('approved','rejected') then v_actor else decided_by end,
      decision_note=coalesce(v_note,decision_note),
      decided_at=case when p_next_status in ('approved','rejected') then now() else decided_at end,
      updated_at=now()
  where id=p_approval_id and status=v_before.status
  returning * into v_after;
  if not found then raise exception 'Approval request changed concurrently; reload and retry' using errcode = '40001'; end if;

  insert into public.admin_audit_log(actor_user_id,action,target_type,target_id,before_state,after_state)
  values (v_actor,'founder_approval_'||p_next_status,'founder_approval',v_after.id::text,
    jsonb_build_object('status',v_before.status,'decision_note',v_before.decision_note),
    jsonb_build_object('status',v_after.status,'decision_note',v_after.decision_note,
      'approval_category',v_after.approval_category,'approval_type',v_after.approval_type));
  return to_jsonb(v_after);
end;
$$;

revoke all on function public.taskbuddy_admin_create_approval(text,text,text,text,text,text,text,jsonb,jsonb,uuid) from public, anon;
revoke all on function public.taskbuddy_admin_transition_approval(uuid,text,text) from public, anon;
grant execute on function public.taskbuddy_admin_create_approval(text,text,text,text,text,text,text,jsonb,jsonb,uuid) to authenticated;
grant execute on function public.taskbuddy_admin_transition_approval(uuid,text,text) to authenticated;

comment on table public.taskbuddy_founder_approvals is
  'Canonical approval request records with logical Customer/Partner/Platform classification; folders are views, not duplicate records.';
comment on function public.taskbuddy_admin_transition_approval(uuid,text,text) is
  'Founder-only, row-locked approval state transition with atomic admin audit event. Completed is reserved for verified downstream execution workflows.';

commit;
