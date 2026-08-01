import { api } from "./client";

export type UserRole = "admin" | "teacher" | "bursar" | "parent";
export type UserStatus = "active" | "suspended";

export interface UserOut {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
}

export function fetchUsers() {
  return api.get<UserOut[]>("/api/v1/users/");
}