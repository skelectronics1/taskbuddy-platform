-- Seed the Owner-confirmed launch category set as Draft only.
-- No category is activated by this migration.
insert into public.service_categories (slug,name,description,activation_status,pricing_mode,requires_partner_opt_in) values
('home-services','Home Services','Basic household and home assistance. Detailed scope and price require review before launch.','draft','scope',false),
('hospital-assistance','Hospital Assistance','Non-medical assistance and support only; no diagnosis or clinical treatment.','draft','scope',false),
('government-office-assistance','Government Office Assistance','Permitted official-office assistance. Bank-related work is excluded.','draft','scope',false),
('document-form-assistance','Document & Form Assistance','Permitted document and form assistance; no legal or financial representation.','draft','scope',false),
('office-business-assistance','Office & Business Assistance','Permitted office and business errands; bank-related work is excluded.','draft','scope',false),
('pickup-drop','Pickup & Drop','Launch scope limited to Partner cycle or two-wheeler, subject to item and capacity checks.','draft','scope',false),
('senior-citizen-assistance','Senior Citizen Assistance','Everyday non-medical assistance for senior citizens.','draft','scope',false),
('other-personal-tasks','Other Personal Tasks','Only lawful, safe and explicitly approved personal tasks.','draft','quote',false)
on conflict (slug) do nothing;
