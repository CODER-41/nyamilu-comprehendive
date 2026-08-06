import { api } from "./client";

export type CbcLevel = "EE" | "ME" | "AE" | "BE";
export type AssessmentType = "continuous" | "terminal";

export interface SubjectOut {
  id: string;
  name: string;
  grade_level: string;
}

export interface SubjectCreate {
  name: string;
  grade_level: string;
}

export interface AssessmentCreate {
  learner_id: string;
  subject_id: string;
  term: string;
  assessment_type: AssessmentType;
  score: number;
  teacher_remarks?: string | null;
  head_remarks?: string | null;
}

export interface AssessmentOut {
  id: string;
  learner_id: string;
  subject_id: string;
  term: string;
  assessment_type: AssessmentType;
  score: number;
  cbc_level: CbcLevel;
  teacher_remarks: string | null;
  head_remarks: string | null;
  recorded_by: string;
}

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

export function fetchSubjects(gradeLevel?: string) {
  const query = gradeLevel ? `?grade_level=${encodeURIComponent(gradeLevel)}` : "";
  return api.get<SubjectOut[]>(`/api/v1/academics/subjects${query}`);
}

export function createSubject(payload: SubjectCreate) {
  return api.post<SubjectOut>("/api/v1/academics/subjects", payload);
}

export function submitAssessment(payload: AssessmentCreate) {
  return api.post<AssessmentOut>("/api/v1/academics/assessments", payload);
}

export function fetchReportCard(learnerId: string, term: string) {
  return api.get<ReportCardOut>(`/api/v1/academics/report-card/${learnerId}?term=${encodeURIComponent(term)}`);
}

export const CBC_LEVEL_META: Record<CbcLevel, { label: string; range: string; tone: string }> = {
  EE: { label: "Exceeding Expectations", range: "80–100%", tone: "bg-success/15 text-success" },
  ME: { label: "Meeting Expectations", range: "50–79%", tone: "bg-primary/15 text-primary" },
  AE: { label: "Approaching Expectations", range: "30–49%", tone: "bg-warning/25 text-warning-foreground" },
  BE: { label: "Below Expectations", range: "0–29%", tone: "bg-destructive/15 text-destructive" },
};

export function scoreToLevel(score: number): CbcLevel {
  if (score >= 80) return "EE";
  if (score >= 50) return "ME";
  if (score >= 30) return "AE";
  return "BE";
}