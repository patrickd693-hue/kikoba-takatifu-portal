# KIKOBA TAKATIFU Portal

Independent React + TypeScript portal scaffold, using Supabase Auth/PostgreSQL and designed for Cloudflare Pages.

## Current state

- [x] GitHub repository connected and source scaffold committed.
- [x] Latest Version 32 functional reference reviewed.
- [x] React/Vite application shell and Supabase integration points.
- [x] Initial PostgreSQL schema and row-level access policies.
- [x] Role-aware login and first transaction workflow.
- [ ] Configure Supabase project and apply migrations.
- [ ] Add secure invitation/provisioning workflow for profiles.
- [ ] Complete loan, repayment, interest, penalties, social-fund, shares and reporting modules.
- [ ] Add reversal workflow, reconciliation tests, backup/restore tests and security review.
- [ ] Deploy staging and complete user acceptance testing.

**This is an early development scaffold, not a production-ready financial system. Do not enter live member records until outstanding release gates are passed.**

## Local development

Requires Node.js 20+.

```bash
npm install
cp .env.example .env.local
# Fill in Supabase project URL and publishable/anon key
npm run dev
```

Apply SQL files under `supabase/migrations` to a fresh Supabase project. Create the first Admin Auth user, then run the commented bootstrap SQL in the migration with that user's email. Do not expose a service-role key in browser code.

## Accounting baseline

Member statement credits are positive and debits negative: share/social/entrance contributions, repayments and penalty payments are positive; loan advances, interest charges and penalties charged are negative. Shares and social funds are not ordinary income. See `docs/ACCOUNTING_RULES.md`.

## Production release

Follow `docs/SECURITY_AND_RELEASE_CHECKLIST.md`. Verify RLS, member data isolation, immutable ledger behavior, financial reconciliation, backups and restore before launch.
