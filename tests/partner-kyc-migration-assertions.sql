\set ON_ERROR_STOP on
insert into auth.users(id) values
 ('00000000-0000-4000-8000-000000000001'),
 ('00000000-0000-4000-8000-000000000002'),
 ('00000000-0000-4000-8000-000000000003');

-- Partner creates a draft profile; KYC identity values are not client-supplied.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
select set_config('request.jwt.claims','{"app_metadata":{"taskbuddy_role":"partner"}}',false);
insert into public.partner_profiles(user_id,display_name,city,state,date_of_birth)
values ('00000000-0000-4000-8000-000000000001','Client supplied name','Client city','Client state','1990-01-01');
do $$ begin
 if exists(select 1 from public.partner_profiles where user_id='00000000-0000-4000-8000-000000000001'
   and (display_name<>'' or city<>'' or state<>'' or date_of_birth is not null)) then
  raise exception 'Partner profile accepted unverified identity fields';
 end if;
end $$;

insert into public.partner_kyc_enrollments(partner_user_id,consent_version,consent_at)
values ('00000000-0000-4000-8000-000000000001','v1',now());

-- Exact document reuse across two Partner accounts must be stopped for Admin review.
insert into public.partner_kyc_enrollments(partner_user_id,consent_version,consent_at)
values ('00000000-0000-4000-8000-000000000002','v1',now());
do $duplicate_screen$ declare v_first jsonb; v_second jsonb; begin
 v_first := public.register_partner_kyc_fingerprint(
  '00000000-0000-4000-8000-000000000001'::uuid,
  (select id from public.partner_kyc_enrollments where partner_user_id='00000000-0000-4000-8000-000000000001'::uuid),
  'pan'::text,repeat('a',64)::text,'camera_ocr'::text,null::uuid
 );
 v_second := public.register_partner_kyc_fingerprint(
  '00000000-0000-4000-8000-000000000002'::uuid,
  (select id from public.partner_kyc_enrollments where partner_user_id='00000000-0000-4000-8000-000000000002'::uuid),
  'pan'::text,repeat('a',64)::text,'camera_ocr'::text,null::uuid
 );
 if v_first->>'result'<>'clear' or v_second->>'result'<>'exact_duplicate' or (v_second->>'blocked')::boolean is not true then
  raise exception 'Exact duplicate document was not blocked';
 end if;
 if not exists(select 1 from public.partner_kyc_duplicate_checks
  where partner_user_id='00000000-0000-4000-8000-000000000002'
    and result='exact_duplicate' and match_scope='cross_partner'
    and matched_partner_reference is not null
    and matched_partner_reference <> encode(sha256(convert_to('00000000-0000-4000-8000-000000000001','UTF8')),'hex')) then
  raise exception 'Cross-account duplicate was not recorded with opaque reference';
 end if;
 if not exists(select 1 from public.partner_kyc_enrollments
  where partner_user_id='00000000-0000-4000-8000-000000000002' and status='manual_review') then
  raise exception 'Duplicate enrollment was not routed to manual review';
 end if;
if not has_function_privilege('service_role','public.register_partner_kyc_fingerprint(uuid,uuid,text,text,text,uuid)','EXECUTE')
    or has_function_privilege('authenticated','public.register_partner_kyc_fingerprint(uuid,uuid,text,text,text,uuid)','EXECUTE') then
  raise exception 'Fingerprint RPC execution is not restricted to service_role';
 end if;
end $duplicate_screen$;

do $$ begin
 update public.partner_profiles set display_name='forged name'
 where user_id='00000000-0000-4000-8000-000000000001';
 raise exception 'Direct Partner identity update was allowed';
exception when raise_exception then
 if sqlerrm='Direct Partner identity update was allowed' then raise; end if;
end $$;

-- Required documents must all be human-verified before enrollment approval.
insert into public.partner_kyc_capture_sessions(partner_user_id,enrollment_id,document_type,document_side,nonce_hash,status,expires_at,consumed_at,consent_version,consent_at,object_path)
select '00000000-0000-4000-8000-000000000001',e.id,d.document_type,d.document_side,
 'test-'||d.document_type||'-'||d.document_side,'uploaded',now()+interval '10 minutes',now(),'test-kyc-consent-v1',now(),
 '00000000-0000-4000-8000-000000000001/'||d.document_type||'/'||d.document_side||'/test.jpg'
from public.partner_kyc_enrollments e
cross join (values ('aadhaar','front'),('aadhaar','back'),('pan','front'),('driving_license','front')) as d(document_type,document_side)
where e.partner_user_id='00000000-0000-4000-8000-000000000001';

insert into public.partner_kyc_review_cases(partner_user_id,enrollment_id,capture_session_id,document_type,document_side,review_status,
 capture_method,storage_bucket,storage_object_path,ocr_validation_status,qr_validation_status,source_verification_status)
select '00000000-0000-4000-8000-000000000001',e.id,s.id,s.document_type,s.document_side,'pending',
 'in_app_camera','partner-kyc-private',s.object_path,'passed','not_present','verified'
from public.partner_kyc_enrollments e
join public.partner_kyc_capture_sessions s on s.partner_user_id=e.partner_user_id
where e.partner_user_id='00000000-0000-4000-8000-000000000001' and s.document_type in ('aadhaar','pan','driving_license');

do $assert$ begin
 update public.partner_kyc_enrollments set workflow_stage='pan'
 where partner_user_id='00000000-0000-4000-8000-000000000001';
 raise exception 'KYC workflow skipped Aadhaar verification';
exception when raise_exception then
 if sqlerrm='KYC workflow skipped Aadhaar verification' then raise; end if;
end $assert$;

update public.partner_kyc_review_cases set review_status='verified'
where partner_user_id='00000000-0000-4000-8000-000000000001' and document_type='aadhaar' and document_side='front';
do $assert$ begin
 if (select workflow_stage from public.partner_kyc_enrollments where partner_user_id='00000000-0000-4000-8000-000000000001') <> 'aadhaar' then
  raise exception 'KYC advanced before Aadhaar back was verified';
 end if;
end $assert$;
update public.partner_kyc_review_cases set review_status='verified'
where partner_user_id='00000000-0000-4000-8000-000000000001' and document_type='aadhaar' and document_side='back';
do $assert$ begin
 if not exists(select 1 from public.partner_kyc_enrollments
  where partner_user_id='00000000-0000-4000-8000-000000000001' and workflow_stage='pan') then
  raise exception 'Aadhaar approval did not advance KYC to PAN';
 end if;
end $assert$;
update public.partner_kyc_review_cases set review_status='verified'
where partner_user_id='00000000-0000-4000-8000-000000000001' and document_type='pan';
update public.partner_kyc_review_cases set review_status='verified'
where partner_user_id='00000000-0000-4000-8000-000000000001' and document_type='driving_license';

-- Three failed liveness attempts route to Admin Review, never automatic rejection.
update public.partner_kyc_enrollments
set face_liveness_status='failed',face_attempts=3
where partner_user_id='00000000-0000-4000-8000-000000000001';
do $face_review$ begin
 if not exists(select 1 from public.partner_kyc_enrollments
   where partner_user_id='00000000-0000-4000-8000-000000000001'
     and workflow_stage='admin_review' and status='manual_review') then
  raise exception 'Third failed face attempt did not route to Admin Review';
 end if;
end $face_review$;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
select set_config('request.jwt.claims','{"app_metadata":{"taskbuddy_role":"admin"}}',false);
insert into public.partner_kyc_capture_sessions(partner_user_id,enrollment_id,document_type,document_side,nonce_hash,status,expires_at,consumed_at,consent_version,consent_at,object_path,mime_type)
select '00000000-0000-4000-8000-000000000001',id,'face','single','face-test','uploaded',now()+interval '10 minutes',now(),'test-face-consent-v1',now(),
 '00000000-0000-4000-8000-000000000001/face/single/live.jpg','image/jpeg'
from public.partner_kyc_enrollments where partner_user_id='00000000-0000-4000-8000-000000000001';
insert into public.partner_live_photos(partner_user_id,object_path,mime_type,captured_at,status,capture_session_id,capture_method)
select '00000000-0000-4000-8000-000000000001',s.object_path,'image/jpeg',now(),'reviewed',s.id,'in_app_camera'
from public.partner_kyc_capture_sessions s where s.nonce_hash='face-test';

update public.partner_kyc_enrollments
set legal_name='Verified Partner',father_name='Verified Father',gender='female',
    date_of_birth='1994-05-06',
    residential_address='{"line1":"Verified address","city":"Patna","state":"Bihar","pincode":"800001"}'::jsonb,
    face_liveness_status='manual_verified',face_match_status='matched',
    face_reference_id='provider-face-reference',
    face_match_results='{"aadhaar":"matched","pan":"matched","driving_license":"matched"}'::jsonb
where partner_user_id='00000000-0000-4000-8000-000000000001';
update public.partner_kyc_enrollments
set status='approved',workflow_stage='completed',
    reviewed_by='00000000-0000-4000-8000-000000000002',
    reviewed_at=now(),approved_at=now()
where partner_user_id='00000000-0000-4000-8000-000000000001';

do $$ begin
 if not exists(select 1 from public.partner_profiles where user_id='00000000-0000-4000-8000-000000000001'
   and display_name='Verified Partner' and legal_name='Verified Partner'
   and date_of_birth='1994-05-06' and gender='female' and father_name='Verified Father'
   and city='Patna' and state='Bihar'
   and residential_address->>'pincode'='800001'
   and kyc_verified_at is not null) then
  raise exception 'Approved KYC did not sync to Partner profile';
 end if;
end $$;

do $retention$ begin
 if (select count(*) from public.partner_kyc_retention_jobs
     where enrollment_id=(select id from public.partner_kyc_enrollments where partner_user_id='00000000-0000-4000-8000-000000000001')) <> 5 then
  raise exception 'Approved KYC did not queue all four document images and live face image for deletion';
 end if;
 if exists(select 1 from public.partner_kyc_review_cases
   where partner_user_id='00000000-0000-4000-8000-000000000001' and retention_status<>'pending_delete') then
  raise exception 'KYC document images were not queued for deletion';
 end if;
 if not exists(select 1 from public.partner_live_photos
   where partner_user_id='00000000-0000-4000-8000-000000000001' and retention_status='pending_delete') then
  raise exception 'Live face image was not queued for deletion';
 end if;
end $retention$;

-- Use a third Partner fixture: account 2 is already in manual_review from duplicate screening.
-- Activation must remain blocked until the canonical KYC enrollment is approved.
insert into public.partner_profiles(user_id)
values ('00000000-0000-4000-8000-000000000003');

-- Admin cannot activate another Partner without approved KYC, even if legacy provider switch is OFF.
do $assert$ begin
 update public.partner_profiles set onboarding_status='verified'
 where user_id='00000000-0000-4000-8000-000000000003';
 raise exception 'Partner activation bypassed canonical KYC approval';
exception when raise_exception then
 if sqlerrm='Partner activation bypassed canonical KYC approval' then raise; end if;
end $assert$;

insert into public.partner_basic_skill_declarations(partner_user_id,skill_key,can_perform)
select '00000000-0000-4000-8000-000000000001', 'skill_'||n, true from generate_series(1,5) n;
-- Skill documents and Skill Storage cannot be submitted until the Partner account is approved.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
select set_config('request.jwt.claims','{"app_metadata":{"taskbuddy_role":"partner"}}',false);
set role authenticated;
do $$ begin
 insert into public.partner_skill_documents(partner_user_id,skill_name,document_type,object_path,capture_method)
 values ('00000000-0000-4000-8000-000000000001','Electrical','certificate','partner/skill-1','in_app_camera');
 raise exception 'Skill submission was allowed before account approval';
exception when insufficient_privilege then null;
end $$;
do $assert$ begin
 insert into storage.objects(bucket_id,name) values ('partner-skills-private','00000000-0000-4000-8000-000000000001/preapproval.jpg');
 raise exception 'Skill storage upload was allowed before account approval';
exception when insufficient_privilege then null;
end $assert$;
reset role;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
select set_config('request.jwt.claims','{"app_metadata":{"taskbuddy_role":"admin"}}',false);
update public.partner_profiles set onboarding_status='verified'
where user_id='00000000-0000-4000-8000-000000000001';
insert into public.partner_kyc_capture_sessions(partner_user_id,enrollment_id,document_type,nonce_hash,status,expires_at,consumed_at,consent_version,consent_at,object_path)
select '00000000-0000-4000-8000-000000000001',id,'skill_certificate','test-hash','uploaded',now()+interval '10 minutes',now(),'test-skill-consent-v1',now(),
 '00000000-0000-4000-8000-000000000001/skill_certificate/approved.jpg'
from public.partner_kyc_enrollments where partner_user_id='00000000-0000-4000-8000-000000000001' and status='approved';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
select set_config('request.jwt.claims','{"app_metadata":{"taskbuddy_role":"partner"}}',false);
set role authenticated;
do $assert$ begin
 insert into storage.objects(bucket_id,name)
 values ('partner-skills-private','00000000-0000-4000-8000-000000000001/skill_certificate/direct.jpg');
 raise exception 'Direct skill bucket upload bypassed signed capture workflow';
exception when insufficient_privilege then null;
end $assert$;
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
select set_config('request.jwt.claims','{"app_metadata":{"taskbuddy_role":"partner"}}',false);
set role authenticated;
insert into public.partner_skill_documents(partner_user_id,skill_name,document_type,object_path,capture_method,capture_session_id)
select '00000000-0000-4000-8000-000000000001','Electrical','certificate',s.object_path,'in_app_camera',s.id
from public.partner_kyc_capture_sessions s where s.nonce_hash='test-hash';
reset role;

update public.partner_skill_documents
set status='approved',reviewed_by='00000000-0000-4000-8000-000000000002',reviewed_at=now()
where partner_user_id='00000000-0000-4000-8000-000000000001';
do $skill_retention$ begin
 if not exists(select 1 from public.partner_kyc_retention_jobs
   where evidence_type='skill_document' and storage_bucket='partner-skills-private'
     and storage_object_path='00000000-0000-4000-8000-000000000001/skill_certificate/approved.jpg') then
  raise exception 'Approved Skill evidence was not queued for deletion';
 end if;
end $skill_retention$;

-- DigiLocker is a supported future provider identifier, without storing credentials/tokens.
insert into public.partner_kyc_provider_events(partner_user_id,provider_key,document_type,event_type,status,provider_reference,metadata)
values ('00000000-0000-4000-8000-000000000001','digilocker','aadhaar','document_received','received','dl-test-ref','{"consent":"test"}');
) then
  raise exception 'Cross-account duplicate was not recorded with opaque reference';
 end if;
 if not exists(select 1 from public.partner_kyc_enrollments
  where partner_user_id='00000000-0000-4000-8000-000000000002' and status='manual_review') then
  raise exception 'Duplicate enrollment was not routed to manual review';
 end if;
end $duplicate_screen$;
reset role;


do $$ begin
 update public.partner_profiles set display_name='forged name'
 where user_id='00000000-0000-4000-8000-000000000001';
 raise exception 'Direct Partner identity update was allowed';
exception when raise_exception then
 if sqlerrm='Direct Partner identity update was allowed' then raise; end if;
end $$;

-- Required documents must all be human-verified before enrollment approval.
insert into public.partner_kyc_capture_sessions(partner_user_id,enrollment_id,document_type,document_side,nonce_hash,status,expires_at,consumed_at,consent_version,consent_at,object_path)
select '00000000-0000-4000-8000-000000000001',e.id,d.document_type,d.document_side,
 'test-'||d.document_type||'-'||d.document_side,'uploaded',now()+interval '10 minutes',now(),'test-kyc-consent-v1',now(),
 '00000000-0000-4000-8000-000000000001/'||d.document_type||'/'||d.document_side||'/test.jpg'
from public.partner_kyc_enrollments e
cross join (values ('aadhaar','front'),('aadhaar','back'),('pan','front'),('driving_license','front')) as d(document_type,document_side)
where e.partner_user_id='00000000-0000-4000-8000-000000000001';

insert into public.partner_kyc_review_cases(partner_user_id,enrollment_id,capture_session_id,document_type,document_side,review_status,
 capture_method,storage_bucket,storage_object_path,ocr_validation_status,qr_validation_status,source_verification_status)
select '00000000-0000-4000-8000-000000000001',e.id,s.id,s.document_type,s.document_side,'pending',
 'in_app_camera','partner-kyc-private',s.object_path,'passed','not_present','verified'
from public.partner_kyc_enrollments e
join public.partner_kyc_capture_sessions s on s.partner_user_id=e.partner_user_id
where e.partner_user_id='00000000-0000-4000-8000-000000000001' and s.document_type in ('aadhaar','pan','driving_license');

do $assert$ begin
 update public.partner_kyc_enrollments set workflow_stage='pan'
 where partner_user_id='00000000-0000-4000-8000-000000000001';
 raise exception 'KYC workflow skipped Aadhaar verification';
exception when raise_exception then
 if sqlerrm='KYC workflow skipped Aadhaar verification' then raise; end if;
end $assert$;

update public.partner_kyc_review_cases set review_status='verified'
where partner_user_id='00000000-0000-4000-8000-000000000001' and document_type='aadhaar' and document_side='front';
do $assert$ begin
 if (select workflow_stage from public.partner_kyc_enrollments where partner_user_id='00000000-0000-4000-8000-000000000001') <> 'aadhaar' then
  raise exception 'KYC advanced before Aadhaar back was verified';
 end if;
end $assert$;
update public.partner_kyc_review_cases set review_status='verified'
where partner_user_id='00000000-0000-4000-8000-000000000001' and document_type='aadhaar' and document_side='back';
do $assert$ begin
 if not exists(select 1 from public.partner_kyc_enrollments
  where partner_user_id='00000000-0000-4000-8000-000000000001' and workflow_stage='pan') then
  raise exception 'Aadhaar approval did not advance KYC to PAN';
 end if;
end $assert$;
update public.partner_kyc_review_cases set review_status='verified'
where partner_user_id='00000000-0000-4000-8000-000000000001' and document_type='pan';
update public.partner_kyc_review_cases set review_status='verified'
where partner_user_id='00000000-0000-4000-8000-000000000001' and document_type='driving_license';

-- Three failed liveness attempts route to Admin Review, never automatic rejection.
update public.partner_kyc_enrollments
set face_liveness_status='failed',face_attempts=3
where partner_user_id='00000000-0000-4000-8000-000000000001';
do $face_review$ begin
 if not exists(select 1 from public.partner_kyc_enrollments
   where partner_user_id='00000000-0000-4000-8000-000000000001'
     and workflow_stage='admin_review' and status='manual_review') then
  raise exception 'Third failed face attempt did not route to Admin Review';
 end if;
end $face_review$;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
select set_config('request.jwt.claims','{"app_metadata":{"taskbuddy_role":"admin"}}',false);
insert into public.partner_kyc_capture_sessions(partner_user_id,enrollment_id,document_type,document_side,nonce_hash,status,expires_at,consumed_at,consent_version,consent_at,object_path,mime_type)
select '00000000-0000-4000-8000-000000000001',id,'face','single','face-test','uploaded',now()+interval '10 minutes',now(),'test-face-consent-v1',now(),
 '00000000-0000-4000-8000-000000000001/face/single/live.jpg','image/jpeg'
from public.partner_kyc_enrollments where partner_user_id='00000000-0000-4000-8000-000000000001';
insert into public.partner_live_photos(partner_user_id,object_path,mime_type,captured_at,status,capture_session_id,capture_method)
select '00000000-0000-4000-8000-000000000001',s.object_path,'image/jpeg',now(),'reviewed',s.id,'in_app_camera'
from public.partner_kyc_capture_sessions s where s.nonce_hash='face-test';

update public.partner_kyc_enrollments
set legal_name='Verified Partner',father_name='Verified Father',gender='female',
    date_of_birth='1994-05-06',
    residential_address='{"line1":"Verified address","city":"Patna","state":"Bihar","pincode":"800001"}'::jsonb,
    face_liveness_status='manual_verified',face_match_status='matched',
    face_reference_id='provider-face-reference',
    face_match_results='{"aadhaar":"matched","pan":"matched","driving_license":"matched"}'::jsonb
where partner_user_id='00000000-0000-4000-8000-000000000001';
update public.partner_kyc_enrollments
set status='approved',workflow_stage='completed',
    reviewed_by='00000000-0000-4000-8000-000000000002',
    reviewed_at=now(),approved_at=now()
where partner_user_id='00000000-0000-4000-8000-000000000001';

do $$ begin
 if not exists(select 1 from public.partner_profiles where user_id='00000000-0000-4000-8000-000000000001'
   and display_name='Verified Partner' and legal_name='Verified Partner'
   and date_of_birth='1994-05-06' and gender='female' and father_name='Verified Father'
   and city='Patna' and state='Bihar'
   and residential_address->>'pincode'='800001'
   and kyc_verified_at is not null) then
  raise exception 'Approved KYC did not sync to Partner profile';
 end if;
end $$;

do $retention$ begin
 if (select count(*) from public.partner_kyc_retention_jobs
     where enrollment_id=(select id from public.partner_kyc_enrollments where partner_user_id='00000000-0000-4000-8000-000000000001')) <> 5 then
  raise exception 'Approved KYC did not queue all four document images and live face image for deletion';
 end if;
 if exists(select 1 from public.partner_kyc_review_cases
   where partner_user_id='00000000-0000-4000-8000-000000000001' and retention_status<>'pending_delete') then
  raise exception 'KYC document images were not queued for deletion';
 end if;
 if not exists(select 1 from public.partner_live_photos
   where partner_user_id='00000000-0000-4000-8000-000000000001' and retention_status='pending_delete') then
  raise exception 'Live face image was not queued for deletion';
 end if;
end $retention$;

-- Use a third Partner fixture: account 2 is already in manual_review from duplicate screening.
-- Activation must remain blocked until the canonical KYC enrollment is approved.
insert into public.partner_profiles(user_id)
values ('00000000-0000-4000-8000-000000000003');

-- Admin cannot activate another Partner without approved KYC, even if legacy provider switch is OFF.
do $assert$ begin
 update public.partner_profiles set onboarding_status='verified'
 where user_id='00000000-0000-4000-8000-000000000003';
 raise exception 'Partner activation bypassed canonical KYC approval';
exception when raise_exception then
 if sqlerrm='Partner activation bypassed canonical KYC approval' then raise; end if;
end $assert$;

insert into public.partner_basic_skill_declarations(partner_user_id,skill_key,can_perform)
select '00000000-0000-4000-8000-000000000001', 'skill_'||n, true from generate_series(1,5) n;
-- Skill documents and Skill Storage cannot be submitted until the Partner account is approved.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
select set_config('request.jwt.claims','{"app_metadata":{"taskbuddy_role":"partner"}}',false);
set role authenticated;
do $$ begin
 insert into public.partner_skill_documents(partner_user_id,skill_name,document_type,object_path,capture_method)
 values ('00000000-0000-4000-8000-000000000001','Electrical','certificate','partner/skill-1','in_app_camera');
 raise exception 'Skill submission was allowed before account approval';
exception when insufficient_privilege then null;
end $$;
do $assert$ begin
 insert into storage.objects(bucket_id,name) values ('partner-skills-private','00000000-0000-4000-8000-000000000001/preapproval.jpg');
 raise exception 'Skill storage upload was allowed before account approval';
exception when insufficient_privilege then null;
end $assert$;
reset role;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
select set_config('request.jwt.claims','{"app_metadata":{"taskbuddy_role":"admin"}}',false);
update public.partner_profiles set onboarding_status='verified'
where user_id='00000000-0000-4000-8000-000000000001';
insert into public.partner_kyc_capture_sessions(partner_user_id,enrollment_id,document_type,nonce_hash,status,expires_at,consumed_at,consent_version,consent_at,object_path)
select '00000000-0000-4000-8000-000000000001',id,'skill_certificate','test-hash','uploaded',now()+interval '10 minutes',now(),'test-skill-consent-v1',now(),
 '00000000-0000-4000-8000-000000000001/skill_certificate/approved.jpg'
from public.partner_kyc_enrollments where partner_user_id='00000000-0000-4000-8000-000000000001' and status='approved';
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
select set_config('request.jwt.claims','{"app_metadata":{"taskbuddy_role":"partner"}}',false);
set role authenticated;
do $assert$ begin
 insert into storage.objects(bucket_id,name)
 values ('partner-skills-private','00000000-0000-4000-8000-000000000001/skill_certificate/direct.jpg');
 raise exception 'Direct skill bucket upload bypassed signed capture workflow';
exception when insufficient_privilege then null;
end $assert$;
reset role;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
select set_config('request.jwt.claims','{"app_metadata":{"taskbuddy_role":"partner"}}',false);
set role authenticated;
insert into public.partner_skill_documents(partner_user_id,skill_name,document_type,object_path,capture_method,capture_session_id)
select '00000000-0000-4000-8000-000000000001','Electrical','certificate',s.object_path,'in_app_camera',s.id
from public.partner_kyc_capture_sessions s where s.nonce_hash='test-hash';
reset role;

update public.partner_skill_documents
set status='approved',reviewed_by='00000000-0000-4000-8000-000000000002',reviewed_at=now()
where partner_user_id='00000000-0000-4000-8000-000000000001';
do $skill_retention$ begin
 if not exists(select 1 from public.partner_kyc_retention_jobs
   where evidence_type='skill_document' and storage_bucket='partner-skills-private'
     and storage_object_path='00000000-0000-4000-8000-000000000001/skill_certificate/approved.jpg') then
  raise exception 'Approved Skill evidence was not queued for deletion';
 end if;
end $skill_retention$;

-- DigiLocker is a supported future provider identifier, without storing credentials/tokens.
insert into public.partner_kyc_provider_events(partner_user_id,provider_key,document_type,event_type,status,provider_reference,metadata)
values ('00000000-0000-4000-8000-000000000001','digilocker','aadhaar','document_received','received','dl-test-ref','{"consent":"test"}');
