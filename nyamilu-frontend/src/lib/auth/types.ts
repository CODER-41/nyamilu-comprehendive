export type Role = "admin" | "teacher" | "bursar" | "parent";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  // Role-specific hints
  teacherClassId?: string; // class teacher assignment
  parentChildIds?: string[]; // learners this parent guards
  phone?: string;
  avatarUrl?: string;
}

export interface AuthSession {
  user: AuthUser;
  token: string;
  issuedAt: number;
}
