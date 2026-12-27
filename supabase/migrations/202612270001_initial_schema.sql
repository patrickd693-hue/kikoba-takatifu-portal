-- KIKOBA TAKATIFU initial schema.
-- Apply to a fresh Supabase project. Review before production deployment.

create extension if not exists pgcrypto;

create type public.app_role as enum ('admin','treasury','member');
create type public.tx_direction as enum ('credit','debit');
create type public.tx_type as enum (
  'share_contribution','share_refund','entrance_fee',
  'social_contribution','social_expenditure',
  'loan_disbursement','loan_repayment','interest_charge','interest_payment',
  'penalty_charge','penalty_payment','other_credit','other_debit'
);

create table public.members (
  id uuid primary key default gen_random_uuid(),
  member_no text not null unique,
  full_name text not null,
  phone text,
  joined_on date not null default current_date,
  status text not null default 'active' check (status in ('active','inactive','suspended')),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id)
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'member',
  member_id uuid unique references public.members(id) on delete restrict,
  full_name text,
  created_at timestamptz not null default now(),
  constraint member_role_link check ((role = 'member' and member_id is not null) or (role <> 'member' and member_id is null))
);

create table public.ledger_transactions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references public.members(id) on delete restrict,
  transaction_type public.tx_type not null,
  amount_tzs bigint not null check (amount_tzs > 0),
  direction public.tx_direction not null,
  transaction_date date not null default current_date,
  description text,
  receipt_no text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  reversed_transaction_id uuid unique references public.ledger_transactions(id),
  constraint tx_direction_type check (
    (transaction_type in ('loan_disbursement','interest_charge','penalty_charge','share_refund','social_expenditure','other_debit') and direction='debit')
    or
    (transaction_type in ('share_contribution','entrance_fee','social_contribution','loan_repayment','interest_payment','penalty_payment','other_credit') and direction='credit')
  )
);
create index ledger_member_date_idx on public.ledger_transactions(member_id, transaction_date desc);
create index ledger_date_idx on public.ledger_transactions(transaction_date desc);
create unique index ledger_receipt_unique on public.ledger_transactions(receipt_no) where receipt_no is not null;

create table public.audit_log (
  id bigint generated always as identity primary key,
  table_name text not null,
  record_id text not null,
  action text not null,
  actor_id uuid references auth.users(id),
  occurred_at timestamptz not null default now(),
  old_data jsonb,
  new_data jsonb
);

create or replace function public.current_role()
returns public.app_role
language sql stable security definer
set search_path = ''
as $$
  select role from public.profiles where id = (select auth.uid())
$$;

create or replace function public.current_member_id()
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select member_id from public.profiles where id = (select auth.uid())
$$;

create or replace function public.audit_row_change()
returns trigger language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.audit_log(table_name,record_id,action,actor_id,old_data,new_data)
  values (tg_table_name, coalesce(new.id::text,old.id::text), tg_op, auth.uid(),
          case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) else null end,
          case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) else null end);
  return coalesce(new,old);
end;
$$;

create trigger members_audit after insert or update or delete on public.members
for each row execute function public.audit_row_change();
create trigger transactions_audit after insert or update or delete on public.ledger_transactions
for each row execute function public.audit_row_change();

-- Posted transactions are immutable. Corrections must be represented by a separate reversal and replacement.
create or replace function public.prevent_ledger_mutation()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Posted ledger transactions are immutable; create a reversal and replacement.';
end;
$$;
create trigger ledger_immutable before update or delete on public.ledger_transactions
for each row execute function public.prevent_ledger_mutation();

alter table public.members enable row level security;
alter table public.profiles enable row level security;
alter table public.ledger_transactions enable row level security;
alter table public.audit_log enable row level security;

create policy "staff read members" on public.members for select to authenticated
using (public.current_role() in ('admin','treasury'));
create policy "member reads own member record" on public.members for select to authenticated
using (id = public.current_member_id());
create policy "staff insert members" on public.members for insert to authenticated
with check (public.current_role() in ('admin','treasury') and created_by = auth.uid());
create policy "admin updates members" on public.members for update to authenticated
using (public.current_role()='admin') with check (public.current_role()='admin');

create policy "read own or staff profiles" on public.profiles for select to authenticated
using (id=auth.uid() or public.current_role()='admin');
-- No authenticated INSERT/UPDATE/DELETE policy for profiles. Provision roles through trusted SQL/admin process only.

create policy "staff read all ledger" on public.ledger_transactions for select to authenticated
using (public.current_role() in ('admin','treasury'));
create policy "member reads own ledger" on public.ledger_transactions for select to authenticated
using (member_id = public.current_member_id());
create policy "staff insert ledger" on public.ledger_transactions for insert to authenticated
with check (public.current_role() in ('admin','treasury') and created_by=auth.uid());

create policy "admin read audit" on public.audit_log for select to authenticated
using (public.current_role()='admin');
-- No direct client write policy for audit_log; trigger writes are performed by the definer function.

revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;
grant select, insert, update on public.members to authenticated;
grant select on public.profiles to authenticated;
grant select, insert on public.ledger_transactions to authenticated;

-- Bootstrap the first administrator manually after creating their Auth user:
-- insert into public.profiles(id, role, full_name)
-- select id, 'admin', 'Administrator name' from auth.users where email = 'YOUR_ADMIN_EMAIL';
-- Create treasury/member profiles only through a trusted admin process. Member profiles must be linked to a member row.
