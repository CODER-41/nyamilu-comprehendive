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

export interface AttendanceMarkItem {
  learner_id: string;
  status: AttendanceStatus;
}

export interface AttendanceMarkRequest {
  date: string;
  entries: AttendanceMarkItem[];
}

export function fetchClassAttendance(classId: string, date: string) {
  return api.get<AttendanceOut[]>(`/api/v1/attendance/classes/${classId}?date=${encodeURIComponent(date)}`);
}

export function markAttendance(classId: string, payload: AttendanceMarkRequest) {
  return api.post<AttendanceOut[]>(`/api/v1/attendance/classes/${classId}`, payload);
}

export function fetchLearnerAttendance(learnerId: string) {
  return api.get<AttendanceOut[]>(`/api/v1/attendance/learners/${learnerId}`);
}