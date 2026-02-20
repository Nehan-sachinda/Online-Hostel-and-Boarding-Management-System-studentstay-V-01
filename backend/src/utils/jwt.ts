import jwt, { JsonWebTokenError, TokenExpiredError, SignOptions } from 'jsonwebtoken';

// ─── Config ──────────────────────────────────────────────────────────

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

// ─── Types ───────────────────────────────────────────────────────────

export interface JwtPayload {
  id: string;
  email: string;
  role: string;
}

export interface VerifyResult {
  valid: true;
  payload: JwtPayload;
}

export interface VerifyError {
  valid: false;
  error: 'expired' | 'invalid' | 'unknown';
  message: string;
}

// ─── Sign ────────────────────────────────────────────────────────────

/**
 * Create a signed JWT access token.
 *
 * @param payload - Data to embed (id, email, role).
 * @param expiresIn - Override default expiry (e.g. '1h', '7d', 3600).
 */
export const signAccessToken = (
  payload: JwtPayload,
  expiresIn?: string | number
): string => {
  const options: SignOptions = {
    expiresIn: (expiresIn ?? JWT_EXPIRES_IN) as any,
  };
  return jwt.sign(payload, JWT_SECRET, options);
};

// ─── Verify ──────────────────────────────────────────────────────────

/**
 * Verify and decode a JWT access token.
 *
 * Returns a discriminated union so callers can handle each case cleanly
 * without try/catch.
 */
export const verifyAccessToken = (token: string): VerifyResult | VerifyError => {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as JwtPayload;
    return { valid: true, payload };
  } catch (err) {
    if (err instanceof TokenExpiredError) {
      return { valid: false, error: 'expired', message: 'Token has expired' };
    }
    if (err instanceof JsonWebTokenError) {
      return { valid: false, error: 'invalid', message: 'Token is invalid' };
    }
    return { valid: false, error: 'unknown', message: 'Token verification failed' };
  }
};
