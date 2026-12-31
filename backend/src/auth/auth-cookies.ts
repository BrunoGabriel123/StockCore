import type { CookieOptions, Response } from 'express';

export const REFRESH_COOKIE_NAME = 'stockcore_rt';

export function refreshCookieOptions(secure: boolean): CookieOptions {
  return {
    httpOnly: true,
    secure,
    sameSite: secure ? 'strict' : 'lax',
    path: '/api/auth',
    maxAge: undefined,
  };
}

export function setRefreshCookie(
  res: Response,
  token: string,
  expiresAt: Date,
  secure: boolean,
): void {
  const maxAgeMs = expiresAt.getTime() - Date.now();
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...refreshCookieOptions(secure),
    maxAge: Math.max(0, maxAgeMs),
    expires: expiresAt,
  });
}

export function clearRefreshCookie(res: Response, secure: boolean): void {
  res.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions(secure));
}