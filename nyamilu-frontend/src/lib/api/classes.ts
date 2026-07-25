import { api } from "./client";

export type GradeLevel = "PP1" | "PP2" | "G1" | "G2" | "G3" | "G4" | "G5" | "G6" | "G7" | "G8" | "G9";
export type ClassStatus = "active" | "archived";

export interface ClassOut {
  id: string;
  grade_level: GradeLevel;
  stream_label: string | null;
  status: ClassStatus;
}

export function fetchClasses() {
  return api.get<ClassOut[]>("/api/v1/classes/");
}

const GRADE_LABELS: Record<GradeLevel, string> = {
  PP1: "PP1", PP2: "PP2",
  G1: "Grade 1", G2: "Grade 2", G3: "Grade 3", G4: "Grade 4",
  G5: "Grade 5", G6: "Grade 6", G7: "Grade 7", G8: "Grade 8", G9: "Grade 9",
};

export function classDisplayName(cls: ClassOut | undefined): string {
  if (!cls) return "—";
  const base = GRADE_LABELS[cls.grade_level] ?? cls.grade_level;
  return cls.stream_label ? `${base} ${cls.stream_label}` : base;
}