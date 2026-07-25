import { api } from "./client";

export type AttendanceStatus = "present" | "absent" | "late";

export interface AttendanceOut {
  id: string;
  learner_id: string;
  class_id: string;
  date: string;
  status: AttendanceStatus;
  recorded_by: string;
}

export function fetchLearnerAttendance(learnerId: string) {
  return api.get<AttendanceOut[]>(`/api/v1/attendance/learners/${learnerId}`);
}
