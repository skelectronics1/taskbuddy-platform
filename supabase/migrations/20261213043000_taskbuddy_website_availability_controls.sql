-- Founder-controlled Customer and Partner website availability.
-- Anonymous clients can read only the two public availability rows.
-- All writes continue through the existing admin-only audited RPC.
insert into public.taskbuddy_feature_controls
  (feature_key, display_name, description, enabled, category, is_locked)
values
  ('customer_website', 'Customer Website', 'Controls public access to the Customer website only. Customer Android app and shared backend remain available.', true, 'apps', false),
  ('partner_website', 'Partner Website', 'Controls public access to the Partner website only. Partner Android app and shared backend remain available.', true, 'apps', false)
on conflict (feature_key) do update
set display_name = excluded.display_name,
    description = excluded.description,
    category = excluded.category,
    is_locked = false,
    updated_at = now();

grant select on public.taskbuddy_feature_controls to anon;
drop policy if exists "Public can read website availability switches" on public.taskbuddy_feature_controls;
create policy "Public can read website availability switches"
on public.taskbuddy_feature_controls
for select to anon
using (feature_key in ('customer_website', 'partner_website'));
