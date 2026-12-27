# Security and release checklist

- [ ] Supabase project created in an appropriate region; database password stored securely.
- [ ] Apply reviewed migrations from `supabase/migrations`.
- [ ] Configure email/password or approved invitation-only authentication.
- [ ] Create the first administrator using the controlled SQL bootstrap procedure; never accept role from public sign-up metadata.
- [ ] Link member profiles to member records using an Admin-only operation.
- [ ] Verify Row Level Security with Admin, Treasury and two distinct Member accounts.
- [ ] Confirm members cannot read other members, group-wide reports, or other member transactions.
- [ ] Confirm Treasury can post transactions and view all statements but cannot change Admin privileges.
- [ ] Confirm posted ledger entries cannot be edited or deleted; use reversals.
- [ ] Test concurrent postings and duplicate receipt/transaction handling.
- [ ] Reconcile cash movement, member balances, loan principal, interest, penalties, shares and social fund.
- [ ] Configure backup policy and complete a successful restore test.
- [ ] Enable MFA for privileged users where supported; enforce strong passwords and session expiry.
- [ ] Review database logs, secrets, CORS, rate limits and incident response.
- [ ] Complete user acceptance testing and obtain committee approval.
- [ ] Deploy to a staging URL first; production only after all gates pass.

**Important:** A free hosting/database tier may pause inactive projects, limit backups, or change its terms. Free tier is suitable for development and controlled testing, not a substitute for an independently verified backup and continuity plan.
