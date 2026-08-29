import { api } from "./client";

export type DayOfWeek = "mon" | "tue" | "wed" | "thu" | "fri";

export interface TimetableEntry {
  id: string;
  class_id: string;
  day_of_week: DayOfWeek;
  start_time: string;
  end_time: string;
  subject_id: string;
  teacher_id: string | null;
}

export function fetchTimetable(classId: string) {
  return api.get<TimetableEntry[]>(`/api/v1/timetable/classes/${classId}`);
}
