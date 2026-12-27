export type Role = "admin" | "treasury" | "member";
export type TransactionType =
  | "share_contribution" | "share_refund" | "entrance_fee"
  | "social_contribution" | "social_expenditure"
  | "loan_disbursement" | "loan_repayment" | "interest_charge" | "interest_payment"
  | "penalty_charge" | "penalty_payment" | "other_credit" | "other_debit";
export interface Profile { id: string; role: Role; member_id: string | null; full_name: string | null; }
export interface Member { id: string; member_no: string; full_name: string; phone: string | null; joined_on: string; status: string; }
export interface LedgerTransaction {
  id: string; member_id: string | null; transaction_type: TransactionType;
  amount_tzs: number; direction: "credit" | "debit"; transaction_date: string;
  description: string | null; receipt_no: string | null; created_at: string;
}
export const signedAmount = (row: Pick<LedgerTransaction, "amount_tzs" | "direction">) =>
  row.direction === "credit" ? row.amount_tzs : -row.amount_tzs;
