# KIKOBA TAKATIFU Portal

Independent web portal for one savings group (KIKOBA KIMOJA), replacing browser-only prototype storage with authenticated PostgreSQL-backed records.

## Project status

Initial repository scaffold. This is **not yet a production financial system** and must not be used for live member records until the backend is configured, migrations are applied, access-control tests pass, and backups/recovery are verified.

## Functional baseline

The implementation follows the latest supplied Version 32 portal specification:

- Roles: Admin, Treasury/Accountant, Member.
- Admin: full group administration and reporting.
- Treasury/Accountant: member registration, transaction entry, reconciliation and statements for any member.
- Member: read-only access to their own statement and profile.
- Registers: members, entrance fees, shares/refunds, loans/repayments, interest, penalties/payments, social fund, general transactions.
- Reports: group cash movement, income, expenditure, share and social summaries, loan balances, penalty position, member balances and individual statements.
- Currency: TZS.
- Language: Swahili and English.
- Domain target: `kikobatakatifu.org`.

## Signed transaction convention

Amounts are stored as integer TZS and transaction direction is explicit:

| Event | Member statement sign |
|---|---:|
| Share contribution / contribution credit | Positive |
| Entrance fee paid | Positive |
| Social contribution | Positive |
| Loan issued / principal advanced | Negative |
| Interest charged | Negative |
| Penalty charged | Negative |
| Loan repayment | Positive |
| Penalty payment | Positive |
| Social fund expenditure allocation | Negative |

Do not treat shares or social fund collections as ordinary income. Keep group cash, member balances, loan principal, interest income and social fund balances separately reportable.

## Architecture

- React + TypeScript + Vite frontend.
- Supabase Auth + PostgreSQL database.
- Row Level Security (RLS) for role- and member-scoped access.
- Cloudflare Pages for frontend hosting; Supabase for managed database/auth.
- No service-role key or database password in browser code.

## Local development

1. Install Node.js 20+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add the Supabase project URL and anon/publishable key.
4. Apply SQL migrations in `supabase/migrations` to a new Supabase project.
5. Run `npm run dev`.

## Deployment gates

Before live use:
1. Configure Supabase Auth and verified user invitations.
2. Apply and review all migrations.
3. Verify RLS with Admin, Treasury and at least two Member accounts.
4. Test transaction sign conventions and statement reconciliation.
5. Test concurrent posting, duplicate prevention, audit history and date cut-offs.
6. Configure backups and perform a restore test.
7. Complete security review and user acceptance testing.
8. Deploy only after all gates pass.

See `docs/SECURITY_AND_RELEASE_CHECKLIST.md` and `docs/ACCOUNTING_RULES.md`.
