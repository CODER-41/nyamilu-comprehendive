import { api } from "./client";

export interface FeesSummaryOut {
  term: string;
  total_collected: number;
  total_outstanding: number;
  learners_with_balance: number;
}

export interface AttendanceSummaryOut {
  date: string;
  class_id: string | null;
  present: number;
  absent: number;
  late: number;
  total: number;
}

export function fetchFeesSummary(term: string) {
  return api.get<FeesSummaryOut>(`/api/v1/fees/summary?term=${encodeURIComponent(term)}`);
}

export function fetchAttendanceSummary(date: string, classId?: string) {
  const params = new URLSearchParams({ date });
  if (classId) params.set("class_id", classId);
  return api.get<AttendanceSummaryOut>(`/api/v1/attendance/summary?${params.toString()}`);
}

export function formatKes(n: number) {
  return `KES ${n.toLocaleString("en-KE")}`;
}