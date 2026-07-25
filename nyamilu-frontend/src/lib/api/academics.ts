import { api } from "./client";

export type CbcLevel = "EE" | "ME" | "AE" | "BE";

export interface ReportCardEntry {
  subject_name: string;
  score: number | null;
  cbc_level: CbcLevel | null;
  teacher_remarks: string | null;
}

export interface ReportCardOut {
  learner_id: string;
  term: string;
  entries: ReportCardEntry[];
}

export function fetchReportCard(learnerId: string) {
  return api.get<ReportCardOut>(`/api/v1/academics/report-card/${learnerId}`);
}

export const CBC_LEVEL_META: Record<CbcLevel, { label: string; tone: string }> = {
  EE: { label: "Exceeding Expectations", tone: "bg-success/15 text-success" },
  ME: { label: "Meeting Expectations", tone: "bg-primary/15 text-primary" },
  AE: { label: "Approaching Expectations", tone: "bg-warning/25 text-warning-foreground" },
  BE: { label: "Below Expectations", tone: "bg-destructive/15 text-destructive" },
};
