-- Use accurate finance receipt and alert wording for Customer Wallet top-ups.
do $migration$
declare v_def text;
begin
 select pg_get_functiondef('public.taskbuddy_record_payment_finance_event()'::regprocedure) into v_def;
 v_def:=replace(v_def,
  '''Customer payment received for TaskBuddy booking''',
  'case when new.purpose=''wallet_topup'' then ''Customer Wallet top-up received'' else ''Customer payment received for TaskBuddy booking'' end');
 v_def:=replace(v_def,
  '''TaskBuddy booking payment - ''||new.purpose',
  'case when new.purpose=''wallet_topup'' then ''TaskBuddy Customer Wallet top-up'' else ''TaskBuddy booking payment - ''||new.purpose end');
 v_def:=replace(v_def,
  '''BOOKING_PAYMENT''',
  'case when new.purpose=''wallet_topup'' then ''WALLET_TOPUP'' else ''BOOKING_PAYMENT'' end');
 v_def:=replace(v_def,
  '''Customer payment received''',
  'case when new.purpose=''wallet_topup'' then ''Customer Wallet top-up received'' else ''Customer payment received'' end');
 v_def:=replace(v_def,
  '''A payment of ₹''||to_char(new.amount,''FM9999999990.00'')||'' was captured and recorded.''',
  'case when new.purpose=''wallet_topup'' then ''A Customer Wallet top-up of ₹''||to_char(new.amount,''FM9999999990.00'')||'' was captured and recorded.'' else ''A payment of ₹''||to_char(new.amount,''FM9999999990.00'')||'' was captured and recorded.'' end');
 execute v_def;
end
$migration$;
