import { api } from "./client";

export type PaymentMethod = "cash" | "mpesa" | "bank";

export interface FeeStructureOut {
  id: string;
  class_id: string;
  term: string;
  amount: number;
  created_by: string;
}

export interface FeeStructureCreate {
  class_id: string;
  term: string;
  amount: number;
}

export interface PaymentCreate {
  learner_id: string;
  term: string;
  amount: number;
  method: PaymentMethod;
  reference_number?: string | null;
}

export interface PaymentOut {
  id: string;
  learner_id: string;
  term: string;
  amount: number;
  method: PaymentMethod;
  reference_number: string | null;
  recorded_by: string;
}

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

export interface PaymentWithReceiptOut {
  payment: PaymentOut;
  receipt: ReceiptOut;
}

export function fetchFeeStructures() {
  return api.get<FeeStructureOut[]>("/api/v1/fees/structures");
}

export function createFeeStructure(payload: FeeStructureCreate) {
  return api.post<FeeStructureOut>("/api/v1/fees/structures", payload);
}

export function recordPayment(payload: PaymentCreate) {
  return api.post<PaymentWithReceiptOut>("/api/v1/fees/payments", payload);
}

export function fetchLearnerBalance(learnerId: string, term: string) {
  return api.get<BalanceOut>(`/api/v1/fees/learners/${learnerId}/balance?term=${encodeURIComponent(term)}`);
}

export function fetchLearnerReceipts(learnerId: string) {
  return api.get<ReceiptOut[]>(`/api/v1/fees/learners/${learnerId}/receipts`);
}

export function formatKes(n: number) {
  return `KES ${n.toLocaleString("en-KE")}`;
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  mpesa: "M-Pesa",
  bank: "Bank Deposit",
};