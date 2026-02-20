/**
 * Guardian linking utilities.
 * Thin re-exports around guardianAPI for convenience.
 */
import { guardianAPI } from './api';

// ─── Types ───────────────────────────────────────────────────────────

export interface GuardianInvite {
  inviteId: string;
  token: string;
  expiresAt: string;
  parentEmail: string;
}

export interface GuardianLink {
  linkId: string;
  studentId: string;
  parentId: string;
  status: 'pending' | 'active' | 'revoked';
}

export interface LinkedStudent {
  linkId: string;
  studentId: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
}

export interface LinkedGuardian {
  linkId: string;
  parentId: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
}

// ─── Functions ───────────────────────────────────────────────────────

/** Student creates an invite for a parent. */
export async function createGuardianInvite(
  parentEmail: string
): Promise<{ success: boolean; data?: GuardianInvite; error?: string }> {
  const result = await guardianAPI.createInvite(parentEmail);
  return {
    success: result.success,
    data: result.data,
    error: result.error || result.message,
  };
}

/** Parent accepts an invite using its token. */
export async function acceptGuardianInvite(
  token: string
): Promise<{ success: boolean; data?: GuardianLink; error?: string }> {
  const result = await guardianAPI.acceptInvite(token);
  return {
    success: result.success,
    data: result.data,
    error: result.error || result.message,
  };
}

/** Parent fetches linked students. */
export async function getParentLinkedStudents(): Promise<{
  success: boolean;
  data?: LinkedStudent[];
  error?: string;
}> {
  const result = await guardianAPI.getLinkedStudents();
  return {
    success: result.success,
    data: result.data ?? [],
    error: result.error || result.message,
  };
}

/** Student fetches linked guardians/parents. */
export async function getMyGuardians(): Promise<{
  success: boolean;
  data?: LinkedGuardian[];
  error?: string;
}> {
  const result = await guardianAPI.getMyGuardians();
  return {
    success: result.success,
    data: result.data ?? [],
    error: result.error || result.message,
  };
}
