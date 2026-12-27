# Accounting and member-statement rules

All amounts are integer Tanzanian shillings (TZS). Never use floating-point arithmetic for posted money. Store a positive absolute amount and an explicit `direction`; calculate the signed member-statement amount as credit = positive and debit = negative.

| Transaction | Direction | Member statement |
|---|---|---:|
| Share contribution | credit | + |
| Share refund | debit | − |
| Entrance fee paid | credit | + |
| Social contribution | credit | + |
| Social expenditure allocated to members | debit | − |
| Loan disbursement | debit | − |
| Principal repayment | credit | + |
| Interest charged | debit | − |
| Interest paid | credit | + |
| Penalty charged | debit | − |
| Penalty payment | credit | + |
| Other credit | credit | + |
| Other debit | debit | − |

Controls:
- Shares are member savings/equity-like member balances, not group income.
- Social fund collections and expenditures are tracked separately from ordinary income.
- Loan principal outstanding is tracked separately from interest receivable/income.
- A penalty charge creates an amount due; a penalty payment settles it and must not be counted as a second penalty charge.
- Every posted transaction is immutable. Corrections use a reversal plus a replacement transaction, with reason and actor captured in the audit log.
- Group cash movement and member statement movement are related but not identical. Do not infer cash solely from member balances.
- Report totals must reconcile to the underlying transaction register for the same date range.
