import { api } from "./client";

export type Severity = "minor" | "moderate" | "severe";

export interface DisciplineRecord {
  id: string;
  learner_id: string;
  category: string;
  description: string;
  action_taken: string | null;
  severity: Severity;
  share_with_parent: boolean;
  recorded_by: string;
}

export interface DisciplineRecordCreate {
  learner_id: string;
  category: string;
  description: string;
  action_taken?: string;
  severity: Severity;
}

export function fetchDisciplineRecords() {
  return api.get<DisciplineRecord[]>("/api/v1/discipline/");
}

export function createDisciplineRecord(payload: DisciplineRecordCreate) {
  return api.post<DisciplineRecord>("/api/v1/discipline/", payload);
}
