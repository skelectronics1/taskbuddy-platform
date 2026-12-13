-- Founder-only business identity and operating expense ledger.
-- Only paid expenses are included in the operating P&L; pending and voided items remain separate.
create table if not exists public.taskbuddy_business_profile (
  id boolean primary key default true check (id = true),
  brand_name text not null default 'TaskBuddy',
  slogan text not null default 'Everyday help. Trusted local partners.',
  legal_name text,
  business_email text,
  business_phone text,
  website_url text,
  registered_address text,
  city text,
  state text,
  postal_code text,
  gstin text,
  pan_last4 text check (pan_last4 is null or length(pan_last4) = 4),
  udyam_registration text,
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
insert into public.taskbuddy_business_profile (id, brand_name, slogan)
values (true, 'TaskBuddy', 'Everyday help. Trusted local partners.')
on conflict (id) do nothing;

create table if not exists public.taskbuddy_business_expenses (
  id uuid primary key default gen_random_uuid(),
  expense_date date not null default current_date,
  category text not null check (category in ('rent','salary','partner_incentive','marketing','software','telecom','travel','legal','compliance','bank_charges','equipment','office_supplies','other')),
  vendor_name text,
  description text not null check (length(btrim(description)) between 3 and 1000),
  amount numeric(12,2) not null check (amount > 0),
  gst_amount numeric(12,2) not null default 0 check (gst_amount >= 0),
  currency text not null default 'INR' check (currency = 'INR'),
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','voided')),
  payment_method text check (payment_method in ('cash','upi','bank_transfer','card','other')),
  payment_reference text,
  receipt_reference text,
  paid_at timestamptz,
  created_by uuid not null references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists taskbuddy_business_expenses_date_idx on public.taskbuddy_business_expenses (expense_date desc);
create index if not exists taskbuddy_business_expenses_status_idx on public.taskbuddy_business_expenses (payment_status, expense_date desc);

alter table public.taskbuddy_business_profile enable row level security;
alter table public.taskbuddy_business_expenses enable row level security;
revoke all on public.taskbuddy_business_profile from anon, authenticated;
revoke all on public.taskbuddy_business_expenses from anon, authenticated;
grant all on public.taskbuddy_business_profile to service_role;
grant all on public.taskbuddy_business_expenses to service_role;

comment on table public.taskbuddy_business_profile is 'Founder-only legal and public business profile for TaskBuddy. No fabricated legal data is seeded.';
comment on table public.taskbuddy_business_expenses is 'Founder-only operating expense register. Only paid records contribute to operating P&L.';
