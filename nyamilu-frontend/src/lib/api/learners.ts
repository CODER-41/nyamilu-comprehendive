import { api } from "./client";

export type LearnerStatus = "active" | "withdrawn" | "graduated";

export interface LearnerOut {
  id: string;
  admission_number: string;
  full_name: string;
  date_of_birth: string;
  class_id: string;
  status: LearnerStatus;
}

export interface LearnerCreate {
  admission_number: string;
  full_name: string;
  date_of_birth: string;
  class_id: string;
}

export interface GuardianLinkCreate {
  guardian_id: string;
  relationship?: string;
}

export function fetchLearners() {
  return api.get<LearnerOut[]>("/api/v1/learners/");
}

export function fetchLearner(id: string) {
  return api.get<LearnerOut>(`/api/v1/learners/${id}`);
}

export function createLearner(payload: LearnerCreate) {
  return api.post<LearnerOut>("/api/v1/learners/", payload);
}

export function linkGuardian(learnerId: string, payload: GuardianLinkCreate) {
  return api.post<{ status: string }>(`/api/v1/learners/${learnerId}/guardians`, payload);
}
