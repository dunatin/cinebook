import { getSessionPayload, sanitizeUser } from "./auth";
import { readDb } from "./db";
import type { PublicUser, UserRole } from "./types";

export function getCurrentUser(): PublicUser | null {
  const payload = getSessionPayload();
  if (!payload) return null;
  const db = readDb();
  const user = db.users.find((u) => u.id === payload.userId && u.isActive);
  if (!user) return null;
  return sanitizeUser(user);
}

export function requireRole(allowed: UserRole[]): PublicUser | null {
  const user = getCurrentUser();
  if (!user) return null;
  if (!allowed.includes(user.role)) return null;
  return user;
}

export function canAccessCinema(user: PublicUser, cinemaId: string): boolean {
  if (user.role === "super_admin") return true;
  if (user.role === "theatre_manager" || user.role === "verification_staff") {
    return user.assignedCinemaIds.includes(cinemaId);
  }
  return false;
}
