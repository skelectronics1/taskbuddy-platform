alter table public.customer_profiles
  add column if not exists gender text;

alter table public.customer_profiles
  drop constraint if exists customer_profiles_gender_check,
  add constraint customer_profiles_gender_check
    check (gender is null or gender = any (array[
      'male'::text,
      'female'::text,
      'other'::text,
      'prefer_not_to_say'::text
    ]));

comment on column public.customer_profiles.gender is
  'Customer-provided gender selection captured at signup. Nullable only for legacy profiles created before this field was introduced.';