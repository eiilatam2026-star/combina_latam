import crypto from 'node:crypto';

export class ConfigurationError extends Error {
  code: string;

  constructor(message: string, code = 'CONFIGURATION_ERROR') {
    super(message);
    this.name = 'ConfigurationError';
    this.code = code;
  }
}

export function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || process.env.ADMIN_EMAILS || 'eiilatam2026@gmail.com')
    .split(',')[0]
    .trim()
    .toLowerCase();
}

export function getAdminPassword(): string {
  const password = process.env.ADMIN_PASSWORD?.trim();
  if (!password || password.length < 14) {
    throw new ConfigurationError(
      'Falta configurar ADMIN_PASSWORD en Vercel con una contraseña de al menos 14 caracteres.',
      'ADMIN_PASSWORD_NOT_CONFIGURED',
    );
  }
  return password;
}

export function getAppSecret(): string {
  const secret = (process.env.APP_SECRET || process.env.PATIENT_HASH_SECRET || process.env.SESSION_SECRET)?.trim();
  if (!secret || secret.length < 32) {
    throw new ConfigurationError(
      'Falta configurar APP_SECRET en Vercel con un valor aleatorio de al menos 32 caracteres.',
      'APP_SECRET_NOT_CONFIGURED',
    );
  }
  return secret;
}

export function hasDatabaseConfiguration(): boolean {
  return Boolean(
    process.env.DATABASE_URL?.trim() ||
      process.env.POSTGRES_URL?.trim() ||
      process.env.NEON_DATABASE_URL?.trim(),
  );
}

export function getDatabaseUrl(): string {
  const url = (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.NEON_DATABASE_URL
  )?.trim();

  if (!url) {
    throw new ConfigurationError(
      'La base de datos no está conectada. Configure DATABASE_URL en Vercel.',
      'DATABASE_NOT_CONFIGURED',
    );
  }

  return url;
}

export function safeEqualText(left: string, right: string): boolean {
  const leftHash = crypto.createHash('sha256').update(left).digest();
  const rightHash = crypto.createHash('sha256').update(right).digest();
  return crypto.timingSafeEqual(leftHash, rightHash);
}
