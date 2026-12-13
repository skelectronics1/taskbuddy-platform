create table if not exists public.support_ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_user_id uuid not null references auth.users(id) on delete restrict,
  sender_role text not null check (sender_role in ('customer','partner','admin')),
  message text not null check (char_length(btrim(message)) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index if not exists support_ticket_messages_ticket_created_idx
  on public.support_ticket_messages(ticket_id, created_at);
alter table public.support_ticket_messages enable row level security;
grant select, insert on public.support_ticket_messages to authenticated;
create policy "Ticket participants and authorized support admins read messages"
on public.support_ticket_messages
for select to authenticated
using (
  exists (
    select 1 from public.support_tickets t
    where t.id = ticket_id
      and (
        (t.requester_user_id = (select auth.uid())
          and t.requester_role = (select public.taskbuddy_app_role()))
        or (select public.taskbuddy_app_role()) = 'admin'
        or (select public.taskbuddy_admin_has_permission('support.read'))
      )
  )
);
create policy "Ticket owners and Super Admin send messages"
on public.support_ticket_messages
for insert to authenticated
with check (
  sender_user_id = (select auth.uid())
  and sender_role = (select public.taskbuddy_app_role())
  and exists (
    select 1 from public.support_tickets t
    where t.id = ticket_id
      and (
        (sender_role in ('customer','partner')
          and t.requester_user_id = (select auth.uid())
          and t.requester_role = sender_role)
        or (sender_role = 'admin'
          and (select public.taskbuddy_app_role()) = 'admin')
      )
  )
);
