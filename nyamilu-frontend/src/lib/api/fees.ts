import { api } from "./client";

export interface BalanceOut {
  learner_id: string;
  term: string;
  balance: number;
}

export interface ReceiptOut {
  id: string;
  payment_id: string;
  receipt_number: string;
  pdf_url: string | null;
}

export function fetchLearnerBalance(learnerId: string) {
  return api.get<BalanceOut>(`/api/v1/fees/learners/${learnerId}/balance`);
}

export function fetchLearnerReceipts(learnerId: string) {
  return api.get<ReceiptOut[]>(`/api/v1/fees/learners/${learnerId}/receipts`);
}

export function formatKes(n: number) {
  return `KES ${n.toLocaleString("en-KE")}`;
}
