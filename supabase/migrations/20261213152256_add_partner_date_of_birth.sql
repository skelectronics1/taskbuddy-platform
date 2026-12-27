alter table public.partner_profiles
  add column if not exists date_of_birth date;

comment on column public.partner_profiles.date_of_birth is
  'Date of birth provided during complete Partner signup; required by the signup service.';
