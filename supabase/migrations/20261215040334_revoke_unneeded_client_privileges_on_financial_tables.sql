
REVOKE TRUNCATE, REFERENCES, TRIGGER
ON TABLE public.taskbuddy_payment_orders, public.taskbuddy_finance_ledger, public.taskbuddy_founder_approvals
FROM anon, authenticated;
