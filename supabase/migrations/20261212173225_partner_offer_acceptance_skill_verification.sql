create or replace function private.apply_partner_offer_response()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
 v_booking record;
 v_partner record;
 v_role text;
 v_required_skill text;
begin
 if new.offer_status is distinct from old.offer_status and new.offer_status='accepted' then
  v_role := (select public.taskbuddy_app_role());
  if auth.uid() is distinct from new.partner_user_id and v_role<>'admin' then raise exception 'OFFER_FORBIDDEN'; end if;
  if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_app' and enabled)
   or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_live_offers' and enabled)
   or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_job_acceptance' and enabled)
   or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_matching' and enabled)
   or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_availability' and enabled) then
   raise exception 'PARTNER_ACCEPTANCE_DISABLED';
  end if;
  select id,partner_user_id,booking_status,required_skill_name into v_booking
   from public.bookings where id=new.booking_id for update;
  if not found then raise exception 'BOOKING_NOT_FOUND'; end if;
  if v_booking.partner_user_id is not null or v_booking.booking_status not in ('requested','matching') then raise exception 'BOOKING_ALREADY_ASSIGNED'; end if;
  select onboarding_status,availability_status into v_partner
   from public.partner_profiles where user_id=new.partner_user_id for update;
  if not found or v_partner.onboarding_status<>'verified' or v_partner.availability_status<>'available' then
   raise exception 'PARTNER_NOT_AVAILABLE';
  end if;
  v_required_skill := lower(regexp_replace(btrim(coalesce(v_booking.required_skill_name,'')), '[[:space:]]+', ' ', 'g'));
  if v_required_skill<>'' then
   if not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_skills' and enabled)
    or not exists(select 1 from public.taskbuddy_feature_controls where feature_key='partner_skill_documents' and enabled) then
    raise exception 'PARTNER_SKILL_MATCHING_DISABLED';
   end if;
   if not exists(
    select 1 from public.partner_skill_documents d
    where d.partner_user_id=new.partner_user_id and d.status='approved'
     and lower(regexp_replace(btrim(d.skill_name), '[[:space:]]+', ' ', 'g'))=v_required_skill
   ) then raise exception 'PARTNER_SPECIALIST_SKILL_NOT_VERIFIED'; end if;
  end if;
  update public.bookings set partner_user_id=new.partner_user_id,booking_status='assigned',updated_at=now()
   where id=new.booking_id and partner_user_id is null;
  if not found then raise exception 'BOOKING_ALREADY_ASSIGNED'; end if;
  new.responded_at=now();
  update public.booking_partner_offers set offer_status='withdrawn',responded_at=now()
   where booking_id=new.booking_id and id<>new.id and offer_status='pending';
  insert into public.booking_events(booking_id,actor_user_id,actor_role,event_type,details)
   values(new.booking_id,new.partner_user_id,'partner','partner_accepted',jsonb_build_object('offer_id',new.id));
 elsif new.offer_status is distinct from old.offer_status then
  new.responded_at=now();
 end if;
 return new;
end;
$function$;
