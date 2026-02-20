import bcrypt from 'bcryptjs';

// ─── Config ──────────────────────────────────────────────────────────

const SALT_ROUNDS = 12;

// ─── Hash ────────────────────────────────────────────────────────────

/**
 * Hash a plain-text password with bcrypt.
 *
 * @param plain - The raw password string.
 * @returns The bcrypt hash.
 */
export const hashPassword = async (plain: string): Promise<string> => {
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  return bcrypt.hash(plain, salt);
};

// ─── Verify ──────────────────────────────────────────────────────────

/**
 * Compare a plain-text password against a bcrypt hash.
 *
 * @param plain - The candidate password.
 * @param hash  - The stored bcrypt hash.
 * @returns `true` when they match.
 */
export const verifyPassword = async (
  plain: string,
  hash: string
): Promise<boolean> => {
  return bcrypt.compare(plain, hash);
};
