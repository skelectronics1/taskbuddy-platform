-- Give newly verified Partners the approved starting operational Cash Credit limit.
-- Amounts are stored in paise: INR 1,500 = 150,000 paise.
alter table public.taskbuddy_partner_cash_limits
  alter column cash_limit_paise set default 150000;

create or replace function private.provision_partner_cash_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.onboarding_status = 'verified' then
    insert into public.taskbuddy_partner_cash_limits (
      partner_user_id,
      cash_limit_paise,
      collected_cash_outstanding_paise,
      limit_status,
      block_reason,
      updated_at
    )
    values (
      new.user_id,
      150000,
      0,
      'active',
      null,
      now()
    )
    on conflict (partner_user_id) do nothing;
  end if;
  return new;
end;
$function$;

revoke all on function private.provision_partner_cash_limit() from public, anon, authenticated;

drop trigger if exists provision_partner_cash_limit_after_verification on public.partner_profiles;
create trigger provision_partner_cash_limit_after_verification
after insert or update of onboarding_status on public.partner_profiles
for each row
execute function private.provision_partner_cash_limit();
