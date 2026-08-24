export type Role = "admin" | "teacher" | "bursar" | "parent";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  avatarUrl?: string;
  teacherClassId?: string;
  parentChildIds?: string[];
}

export interface AuthSession {
  user: AuthUser;
  token: string;
  refreshToken: string;
  issuedAt: number;
}