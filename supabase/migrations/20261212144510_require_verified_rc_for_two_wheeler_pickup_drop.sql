drop policy if exists "Partners select own service categories" on public.partner_service_categories;
create policy "Partners select own service categories"
on public.partner_service_categories for insert to authenticated
with check (
 partner_user_id=(select auth.uid())
 and (select public.taskbuddy_app_role())='partner'
 and exists (
  select 1 from public.service_categories c
  where c.id=partner_service_categories.service_category_id
    and c.activation_status='active'
 )
 and not exists (
  select 1 from public.partner_profiles pp
  join public.service_categories c on c.id=partner_service_categories.service_category_id
  where pp.user_id=(select auth.uid())
    and pp.vehicle_type='two_wheeler'
    and c.slug='pickup-drop'
    and not exists (
      select 1 from public.partner_compliance_documents d
      where d.partner_user_id=(select auth.uid())
        and d.document_kind='vehicle_rc'
        and d.vehicle_type='two_wheeler'
        and d.status='verified'
    )
 )
);
comment on policy "Partners select own service categories" on public.partner_service_categories is 'Requires verified two-wheeler RC before a two-wheeler Partner can select Pickup & Drop.';
