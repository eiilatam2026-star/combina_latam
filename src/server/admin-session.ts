import crypto from 'node:crypto';
import type { ApiRequest, ApiResponse } from './http.ts';
import { getAdminEmail, getAdminPassword, getAppSecret, safeEqualText } from './config.ts';

const COOKIE_NAME = 'combina_admin_session';
const SESSION_SECONDS = 8 * 60 * 60;

type SessionPayload = {
  email: string;
  exp: number;
  nonce: string;
};

function base64UrlEncode(value: string): string {
  return Buffer.from(value, 'utf8').toString('base64url');
}

function base64UrlDecode(value: string): string {
  return Buffer.from(value, 'base64url').toString('utf8');
}

function sign(encodedPayload: string): string {
  return crypto.createHmac('sha256', getAppSecret()).update(encodedPayload).digest('base64url');
}

function parseCookies(req: ApiRequest): Record<string, string> {
  const cookieHeader = req.headers.cookie || '';
  return cookieHeader.split(';').reduce<Record<string, string>>((cookies, item) => {
    const separator = item.indexOf('=');
    if (separator < 0) return cookies;
    const key = item.slice(0, separator).trim();
    const value = item.slice(separator + 1).trim();
    if (key) cookies[key] = decodeURIComponent(value);
    return cookies;
  }, {});
}

function cookieSecurityAttribute(req: ApiRequest): string {
  const forwardedProto = req.headers['x-forwarded-proto'];
  const secure = process.env.VERCEL || forwardedProto === 'https';
  return secure ? '; Secure' : '';
}

export function createSessionToken(email: string): string {
  const payload: SessionPayload = {
    email,
    exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
    nonce: crypto.randomBytes(16).toString('hex'),
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  return `${encodedPayload}.${sign(encodedPayload)}`;
}

export function setSessionCookie(req: ApiRequest, res: ApiResponse, token: string): void {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_SECONDS}${cookieSecurityAttribute(req)}`,
  );
}

export function clearSessionCookie(req: ApiRequest, res: ApiResponse): void {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${cookieSecurityAttribute(req)}`,
  );
}

export function verifyAdminCredentials(email: string, password: string): boolean {
  const expectedEmail = getAdminEmail();
  const expectedPassword = getAdminPassword();
  return safeEqualText(email.trim().toLowerCase(), expectedEmail) && safeEqualText(password, expectedPassword);
}

export function getAdminSession(req: ApiRequest): SessionPayload | null {
  const token = parseCookies(req)[COOKIE_NAME];
  if (!token) return null;

  const [encodedPayload, signature] = token.split('.');
  if (!encodedPayload || !signature) return null;

  const expectedSignature = sign(encodedPayload);
  if (!safeEqualText(signature, expectedSignature)) return null;

  try {
    const payload = JSON.parse(base64UrlDecode(encodedPayload)) as SessionPayload;
    if (!payload.email || !payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    if (!safeEqualText(payload.email.toLowerCase(), getAdminEmail())) return null;
    return payload;
  } catch {
    return null;
  }
}
