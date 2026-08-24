import type { AuthSession, AuthUser, Role } from "./types";

/**
 * Mock authentication layer.
 *
 * Swap this file's implementation for real backend calls later —
 * component code only ever imports { signIn, signOut } from here
 * and reads state from AuthContext.
 */

const MOCK_ENABLED =
  (import.meta.env.VITE_MOCK_AUTH ?? "true") !== "false"; // default on in dev

const MOCK_USERS: Record<Role, AuthUser> = {
  admin: {
    id: "u_admin",
    name: "Mr. Otieno (Head of Institution)",
    email: "admin@nyamilu.sc.ke",
    role: "admin",
    phone: "+254 700 100 001",
  },
  teacher: {
    id: "u_teacher",
    name: "Mrs. Achieng",
    email: "teacher@nyamilu.sc.ke",
    role: "teacher",
    teacherClassId: "cls_grade4",
    phone: "+254 700 100 002",
  },
  bursar: {
    id: "u_bursar",
    name: "Mr. Kariuki",
    email: "bursar@nyamilu.sc.ke",
    role: "bursar",
    phone: "+254 700 100 003",
  },
  parent: {
    id: "u_parent",
    name: "Mrs. Wanjiru",
    email: "parent@nyamilu.sc.ke",
    role: "parent",
    parentChildIds: ["lnr_001", "lnr_007"],
    phone: "+254 722 555 010",
  },
};

function inferRoleFromEmail(email: string): Role {
  const local = email.toLowerCase().split("@")[0];
  if (local.startsWith("admin") || local.startsWith("head")) return "admin";
  if (local.startsWith("teacher") || local.startsWith("tr")) return "teacher";
  if (local.startsWith("bursar") || local.startsWith("finance")) return "bursar";
  return "parent";
}

export async function signIn(email: string, password: string): Promise<AuthSession> {
  if (!MOCK_ENABLED) {
    // TODO: replace with real backend call
    throw new Error("Live backend is not wired yet. Enable VITE_MOCK_AUTH.");
  }
  await new Promise((r) => setTimeout(r, 400));
  if (!email || !password) throw new Error("Enter your email and password.");
  const role = inferRoleFromEmail(email);
  const template = MOCK_USERS[role];
  const user: AuthUser = { ...template, email };
  return {
    user,
    token: `mock.${role}.${Date.now()}`,
    refreshToken: `mock.refresh.${role}.${Date.now()}`,
    issuedAt: Date.now(),
  };
}

export async function signInAsRole(role: Role): Promise<AuthSession> {
  await new Promise((r) => setTimeout(r, 150));
  const user = MOCK_USERS[role];
  return { user, token: `mock.${role}.${Date.now()}`, refreshToken: `mock.refresh.${role}.${Date.now()}`, issuedAt: Date.now() };
}

export async function signOut(): Promise<void> {
  await new Promise((r) => setTimeout(r, 100));
}

export const isDevAuthEnabled = MOCK_ENABLED;
export const mockUsers = MOCK_USERS;
