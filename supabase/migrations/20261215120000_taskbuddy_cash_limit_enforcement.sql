-- TaskBuddy Central Cash Management and Partner Cash Limit enforcement.
-- The limit measures only the TaskBuddy platform-fee + tax share allocated
-- from a confirmed Customer cash collection, not Partner earnings retained.

alter table public.taskbuddy_partner_cash_limits
  drop constraint if exists cash_limit_not_overdrawn;

create or replace function private.taskbuddy_apply_cash_collection_obligation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_booking public.bookings%rowtype;
  v_platform_fee_paise bigint;
  v_tax_paise bigint;
  v_due_total bigint;
begin
  if new.status not in ('customer_confirmed','admin_verified') then return new; end if;
  if tg_op='UPDATE' and old.status in ('customer_confirmed','admin_verified') then return new; end if;

  select * into v_booking from public.bookings
  where id=new.booking_id
    and customer_user_id=new.customer_user_id
    and partner_user_id=new.partner_user_id
  for update;
  if not found then raise exception 'Cash collection does not match the assigned booking participants'; end if;
  if coalesce(v_booking.estimated_total,0)<=0 then raise exception 'Booking total is not valid for cash allocation'; end if;
  if new.amount_paise>round(v_booking.estimated_total*100)::bigint and new.collection_stage<>'materials_or_expense' then
    raise exception 'Cash collection cannot exceed the approved booking total';
  end if;
  if new.collection_stage='materials_or_expense' then return new; end if;

  v_platform_fee_paise:=round(new.amount_paise*greatest(0,v_booking.platform_fee)/v_booking.estimated_total)::bigint;
  v_due_total:=round(new.amount_paise*greatest(0,v_booking.platform_fee+v_booking.gst_amount)/v_booking.estimated_total)::bigint;
  v_tax_paise:=greatest(0,v_due_total-v_platform_fee_paise);

  if v_platform_fee_paise>0 then
    insert into public.taskbuddy_partner_cash_obligations(
      booking_id,partner_user_id,cash_collection_id,obligation_type,amount_paise,
      outstanding_paise,status,idempotency_key,metadata
    ) values (
      new.booking_id,new.partner_user_id,new.id,'platform_fee',v_platform_fee_paise,
      v_platform_fee_paise,'open','cash-collection:'||new.id||':platform-fee',
      jsonb_build_object('collection_amount_paise',new.amount_paise,'allocation_basis','approved_booking_platform_fee_ratio')
    ) on conflict(idempotency_key) do nothing;
  end if;
  if v_tax_paise>0 then
    insert into public.taskbuddy_partner_cash_obligations(
      booking_id,partner_user_id,cash_collection_id,obligation_type,amount_paise,
      outstanding_paise,status,idempotency_key,metadata
    ) values (
      new.booking_id,new.partner_user_id,new.id,'tax_collected_for_platform',v_tax_paise,
      v_tax_paise,'open','cash-collection:'||new.id||':tax',
      jsonb_build_object('collection_amount_paise',new.amount_paise,'allocation_basis','approved_booking_gst_ratio')
    ) on conflict(idempotency_key) do nothing;
  end if;
  select coalesce(sum(amount_paise),0) into v_due_total
  from public.taskbuddy_partner_cash_obligations
  where cash_collection_id=new.id
    and idempotency_key in ('cash-collection:'||new.id||':platform-fee','cash-collection:'||new.id||':tax');

  insert into public.taskbuddy_partner_cash_limits(partner_user_id)
  values(new.partner_user_id) on conflict(partner_user_id) do nothing;
  update public.taskbuddy_partner_cash_limits
  set collected_cash_outstanding_paise=collected_cash_outstanding_paise+v_due_total,
      last_cash_collection_at=new.collected_at,
      limit_status=case
        when cash_limit_paise<=0 then 'not_configured'
        when collected_cash_outstanding_paise+v_due_total>=cash_limit_paise then 'limit_reached'
        else 'active' end,
      block_reason=case
        when cash_limit_paise<=0 then 'Cash limit not configured. Contact TaskBuddy Admin.'
        when collected_cash_outstanding_paise+v_due_total>=cash_limit_paise then 'Cash limit fully used. Refill pending Admin verification.'
        else null end,
      updated_at=now()
  where partner_user_id=new.partner_user_id;
  return new;
end;
$function$;

drop trigger if exists taskbuddy_cash_collection_obligation on public.taskbuddy_cash_collections;
create trigger taskbuddy_cash_collection_obligation
after insert or update of status on public.taskbuddy_cash_collections
for each row execute function private.taskbuddy_apply_cash_collection_obligation();

create or replace function public.taskbuddy_record_partner_cash_collection(
  p_booking_id uuid,p_amount_paise bigint,p_collection_stage text,p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid:=auth.uid();
  v_booking public.bookings%rowtype;
  v_id uuid;
begin
  if v_actor is null or p_amount_paise<=0 or length(btrim(coalesce(p_idempotency_key,'')))<12 then
    raise exception 'Valid Partner session, amount and idempotency key are required';
  end if;
  if public.taskbuddy_app_role()<>'partner' then raise exception 'Partner account required'; end if;
  if p_collection_stage not in ('advance','final','partial','materials_or_expense') then raise exception 'Invalid cash collection stage'; end if;
  select * into v_booking from public.bookings where id=p_booking_id and partner_user_id=v_actor for update;
  if not found then raise exception 'Assigned booking not found for this Partner'; end if;

  insert into public.taskbuddy_cash_collections(
    booking_id,customer_user_id,partner_user_id,recorded_by,amount_paise,
    currency,collection_stage,status,idempotency_key,metadata,collected_at
  ) values (
    v_booking.id,v_booking.customer_user_id,v_actor,v_actor,p_amount_paise,
    'INR',p_collection_stage,'reported',p_idempotency_key,
    jsonb_build_object('source','partner_app'),now()
  ) on conflict(idempotency_key) do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from public.taskbuddy_cash_collections where idempotency_key=p_idempotency_key;
    if v_id is null then raise exception 'Cash collection idempotency conflict'; end if;
  end if;
  return v_id;
end;
$function$;

create or replace function public.taskbuddy_customer_confirm_cash_collection(p_collection_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid:=auth.uid();
  v_row public.taskbuddy_cash_collections%rowtype;
begin
  if public.taskbuddy_app_role()<>'customer' then raise exception 'Customer account required'; end if;
  update public.taskbuddy_cash_collections
  set status='customer_confirmed',customer_confirmed_at=now()
  where id=p_collection_id and customer_user_id=v_actor and status='reported'
  returning * into v_row;
  if not found then raise exception 'Cash collection is not awaiting confirmation for this Customer'; end if;
  return jsonb_build_object('success',true,'collection_id',v_row.id,'status',v_row.status);
end;
$function$;

create or replace function public.taskbuddy_admin_verify_cash_collection(p_collection_id uuid,p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid:=auth.uid();
  v_row public.taskbuddy_cash_collections%rowtype;
begin
  if v_actor is null or not public.taskbuddy_admin_has_permission('cash_management_manage') then
    raise exception 'Not authorized to verify Cash collections';
  end if;
  if length(btrim(coalesce(p_reason,'')))<5 then raise exception 'Verification reason is required'; end if;
  update public.taskbuddy_cash_collections
  set status='admin_verified',admin_verified_by=v_actor,admin_verified_at=now(),
      notes=concat_ws(E'\\n',notes,'Admin verification: '||btrim(p_reason))
  where id=p_collection_id and status in ('reported','customer_confirmed')
  returning * into v_row;
  if not found then raise exception 'Cash collection is not eligible for verification'; end if;
  insert into public.admin_audit_log(actor_user_id,action,target_type,target_id,before_state,after_state)
  values(v_actor,'cash_collection_verified','cash_collection',v_row.id::text,
    jsonb_build_object('status','reported_or_customer_confirmed'),
    jsonb_build_object('status',v_row.status,'reason',btrim(p_reason),'amount_paise',v_row.amount_paise));
  return jsonb_build_object('success',true,'collection_id',v_row.id,'status',v_row.status);
end;
$function$;

create or replace function public.taskbuddy_admin_set_partner_cash_limit(
  p_partner_user_id uuid,p_cash_limit_paise bigint,p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid:=auth.uid();
  v_before jsonb;
  v_after jsonb;
  v_outstanding bigint;
  v_status text;
begin
  if v_actor is null or not public.taskbuddy_admin_has_permission('cash_management_manage') then
    raise exception 'Not authorized to configure Partner Cash Limit';
  end if;
  if p_cash_limit_paise<0 or length(btrim(coalesce(p_reason,'')))<5 then raise exception 'Valid non-negative Cash Limit and reason are required'; end if;
  if not exists(select 1 from public.partner_profiles where user_id=p_partner_user_id) then raise exception 'Partner profile not found'; end if;
  insert into public.taskbuddy_partner_cash_limits(partner_user_id) values(p_partner_user_id) on conflict(partner_user_id) do nothing;
  select jsonb_build_object('cash_limit_paise',cash_limit_paise,'collected_cash_outstanding_paise',collected_cash_outstanding_paise,'limit_status',limit_status),
    collected_cash_outstanding_paise
  into v_before,v_outstanding from public.taskbuddy_partner_cash_limits where partner_user_id=p_partner_user_id for update;
  v_status:=case when p_cash_limit_paise=0 then 'not_configured' when v_outstanding>=p_cash_limit_paise then 'limit_reached' else 'active' end;
  update public.taskbuddy_partner_cash_limits
  set cash_limit_paise=p_cash_limit_paise,limit_status=v_status,
      block_reason=case when v_status='not_configured' then 'Cash limit not configured. Contact TaskBuddy Admin.'
        when v_status='limit_reached' then 'Cash limit fully used. Refill pending Admin verification.' else null end,
      updated_by=v_actor,updated_at=now()
  where partner_user_id=p_partner_user_id;
  select jsonb_build_object('cash_limit_paise',cash_limit_paise,'collected_cash_outstanding_paise',collected_cash_outstanding_paise,
    'available_cash_limit_paise',available_cash_limit_paise,'limit_status',limit_status,'block_reason',block_reason)
  into v_after from public.taskbuddy_partner_cash_limits where partner_user_id=p_partner_user_id;
  insert into public.admin_audit_log(actor_user_id,action,target_type,target_id,before_state,after_state)
  values(v_actor,'partner_cash_limit_configured','partner',p_partner_user_id::text,v_before,v_after||jsonb_build_object('reason',btrim(p_reason)));
  return jsonb_build_object('success',true,'cash_limit',v_after);
end;
$function$;

create or replace function private.guard_partner_cash_limit_offer_acceptance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid:=auth.uid();
  v_enabled boolean;
  v_limit public.taskbuddy_partner_cash_limits%rowtype;
begin
  if new.offer_status<>'accepted' or v_actor is null then return new; end if;
  if new.partner_user_id<>v_actor then raise exception 'Partner cannot accept another Partner offer'; end if;
  select enabled into v_enabled from public.taskbuddy_feature_controls where feature_key='partner_cash_limit_enforcement';
  if v_enabled is distinct from true then return new; end if;
  select * into v_limit from public.taskbuddy_partner_cash_limits where partner_user_id=v_actor;
  if not found or v_limit.limit_status<>'active' or v_limit.available_cash_limit_paise<=0 then
    raise exception '%',coalesce(v_limit.block_reason,'Cash limit not configured. Contact TaskBuddy Admin.');
  end if;
  return new;
end;
$function$;

drop trigger if exists trg_a_partner_cash_limit_offer_acceptance on public.booking_partner_offers;
create trigger trg_a_partner_cash_limit_offer_acceptance
before update of offer_status on public.booking_partner_offers
for each row execute function private.guard_partner_cash_limit_offer_acceptance();

insert into public.taskbuddy_feature_controls(feature_key,display_name,description,enabled,category,is_locked)
values('partner_cash_refills','Partner Cash Limit Refill','Allow Partners to refill TaskBuddy cash dues through verified Razorpay payments. Disabled until end-to-end test validation and Founder approval.',false,'finance',false)
on conflict(feature_key) do nothing;

revoke all on function private.taskbuddy_apply_cash_collection_obligation() from public,anon,authenticated;
revoke all on function private.guard_partner_cash_limit_offer_acceptance() from public,anon,authenticated;
revoke all on function public.taskbuddy_record_partner_cash_collection(uuid,bigint,text,text) from public,anon;
revoke all on function public.taskbuddy_customer_confirm_cash_collection(uuid) from public,anon;
revoke all on function public.taskbuddy_admin_verify_cash_collection(uuid,text) from public,anon;
revoke all on function public.taskbuddy_admin_set_partner_cash_limit(uuid,bigint,text) from public,anon;
grant execute on function public.taskbuddy_record_partner_cash_collection(uuid,bigint,text,text) to authenticated;
grant execute on function public.taskbuddy_customer_confirm_cash_collection(uuid) to authenticated;
grant execute on function public.taskbuddy_admin_verify_cash_collection(uuid,text) to authenticated;
grant execute on function public.taskbuddy_admin_set_partner_cash_limit(uuid,bigint,text) to authenticated;
