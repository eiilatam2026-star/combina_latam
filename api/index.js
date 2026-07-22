import crypto from 'node:crypto';
import pg from 'pg';

const COOKIE_NAME = 'combina_admin_session';
const SESSION_SECONDS = 8 * 60 * 60;

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.end(JSON.stringify(payload));
}

function methodNotAllowed(res, allowed) {
  res.setHeader('Allow', allowed.join(', '));
  return sendJson(res, 405, { error: 'Método no permitido.', code: 'METHOD_NOT_ALLOWED' });
}

function getQuery(req, key) {
  const direct = req.query?.[key];
  if (Array.isArray(direct)) return direct[0];
  if (typeof direct === 'string') return direct;
  try {
    return new URL(req.url || '/', 'http://localhost').searchParams.get(key) || undefined;
  } catch {
    return undefined;
  }
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return req.body.trim() ? JSON.parse(req.body) : {};
  if (Buffer.isBuffer(req.body)) {
    const raw = req.body.toString('utf8');
    return raw.trim() ? JSON.parse(raw) : {};
  }

  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buffer.length;
    if (total > 1_000_000) throw Object.assign(new Error('Solicitud demasiado grande.'), { code: 'PAYLOAD_TOO_LARGE' });
    chunks.push(buffer);
  }
  if (!chunks.length) return {};
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw.trim() ? JSON.parse(raw) : {};
}

function configurationError(message, code) {
  return Object.assign(new Error(message), { code, isConfigurationError: true });
}

function adminEmail() {
  return String(process.env.ADMIN_EMAIL || process.env.ADMIN_EMAILS || 'eiilatam2026@gmail.com')
    .split(',')[0]
    .trim()
    .toLowerCase();
}

function adminPassword() {
  const value = String(process.env.ADMIN_PASSWORD || '').trim();
  if (value.length < 14) {
    throw configurationError(
      'Falta configurar ADMIN_PASSWORD en Vercel con una contraseña de al menos 14 caracteres.',
      'ADMIN_PASSWORD_NOT_CONFIGURED',
    );
  }
  return value;
}

function appSecret() {
  const value = String(
    process.env.APP_SECRET || process.env.PATIENT_HASH_SECRET || process.env.SESSION_SECRET || '',
  ).trim();
  if (value.length < 32) {
    throw configurationError(
      'Falta configurar APP_SECRET en Vercel con un valor aleatorio de al menos 32 caracteres.',
      'APP_SECRET_NOT_CONFIGURED',
    );
  }
  return value;
}

function databaseUrl() {
  const value = String(
    process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL || '',
  ).trim();
  if (!value) {
    throw configurationError(
      'La base de datos no está conectada. Configure DATABASE_URL en Vercel.',
      'DATABASE_NOT_CONFIGURED',
    );
  }
  return value;
}

function hasDatabaseUrl() {
  return Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL);
}

function safeEqual(left, right) {
  const a = crypto.createHash('sha256').update(String(left)).digest();
  const b = crypto.createHash('sha256').update(String(right)).digest();
  return crypto.timingSafeEqual(a, b);
}

function parseCookies(req) {
  return String(req.headers.cookie || '')
    .split(';')
    .reduce((output, item) => {
      const separator = item.indexOf('=');
      if (separator < 0) return output;
      const key = item.slice(0, separator).trim();
      const value = item.slice(separator + 1).trim();
      if (key) output[key] = decodeURIComponent(value);
      return output;
    }, {});
}

function signPayload(encodedPayload) {
  return crypto.createHmac('sha256', appSecret()).update(encodedPayload).digest('base64url');
}

function createSessionToken(email) {
  const payload = {
    email,
    exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
    nonce: crypto.randomBytes(16).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${encoded}.${signPayload(encoded)}`;
}

function setSessionCookie(req, res, token) {
  const secure = Boolean(process.env.VERCEL) || req.headers['x-forwarded-proto'] === 'https';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_SECONDS}${secure ? '; Secure' : ''}`,
  );
}

function clearSessionCookie(req, res) {
  const secure = Boolean(process.env.VERCEL) || req.headers['x-forwarded-proto'] === 'https';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`,
  );
}

function getSession(req) {
  const token = parseCookies(req)[COOKIE_NAME];
  if (!token) return null;
  const [encoded, signature] = token.split('.');
  if (!encoded || !signature || !safeEqual(signature, signPayload(encoded))) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload?.email || !payload?.exp || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    if (!safeEqual(String(payload.email).toLowerCase(), adminEmail())) return null;
    return payload;
  } catch {
    return null;
  }
}

function requireAdmin(req, res) {
  const session = getSession(req);
  if (!session) {
    sendJson(res, 401, { error: 'Sesión administrativa no válida.', code: 'UNAUTHORIZED' });
    return null;
  }
  return session;
}

function getPool() {
  if (!globalThis.__combinaPoolV31) {
    globalThis.__combinaPoolV31 = new pg.Pool({
      connectionString: databaseUrl(),
      ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
      max: Math.max(1, Math.min(Number(process.env.DATABASE_POOL_MAX || 3), 10)),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
    });
    globalThis.__combinaPoolV31.on('error', (error) => console.error('PostgreSQL pool error:', error));
  }
  return globalThis.__combinaPoolV31;
}

const schemaSql = `
CREATE TABLE IF NOT EXISTS patients_anonymized (
  id SERIAL PRIMARY KEY,
  patient_code TEXT NOT NULL UNIQUE,
  identity_fingerprint TEXT,
  year_of_birth INTEGER,
  sex_at_birth TEXT,
  country TEXT,
  city TEXT,
  clinical_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE patients_anonymized ADD COLUMN IF NOT EXISTS patient_code TEXT;
ALTER TABLE patients_anonymized ADD COLUMN IF NOT EXISTS identity_fingerprint TEXT;
ALTER TABLE patients_anonymized ADD COLUMN IF NOT EXISTS year_of_birth INTEGER;
ALTER TABLE patients_anonymized ADD COLUMN IF NOT EXISTS sex_at_birth TEXT;
ALTER TABLE patients_anonymized ADD COLUMN IF NOT EXISTS country TEXT;
ALTER TABLE patients_anonymized ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE patients_anonymized ADD COLUMN IF NOT EXISTS clinical_data JSONB DEFAULT '{}'::jsonb;
ALTER TABLE patients_anonymized ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

UPDATE patients_anonymized
SET identity_fingerprint = UPPER(MD5(RANDOM()::text || CLOCK_TIMESTAMP()::text || id::text))
WHERE identity_fingerprint IS NULL OR identity_fingerprint = '';

ALTER TABLE patients_anonymized ALTER COLUMN identity_fingerprint SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_patient_code ON patients_anonymized(patient_code);
CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_identity_fingerprint ON patients_anonymized(identity_fingerprint);

CREATE TABLE IF NOT EXISTS diagnoses (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL UNIQUE REFERENCES patients_anonymized(id) ON DELETE CASCADE,
  ibd_type TEXT,
  diagnosis_year INTEGER,
  age_at_diagnosis INTEGER
);

ALTER TABLE diagnoses ADD COLUMN IF NOT EXISTS patient_id INTEGER;
ALTER TABLE diagnoses ADD COLUMN IF NOT EXISTS ibd_type TEXT;
ALTER TABLE diagnoses ADD COLUMN IF NOT EXISTS diagnosis_year INTEGER;
ALTER TABLE diagnoses ADD COLUMN IF NOT EXISTS age_at_diagnosis INTEGER;

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  action TEXT,
  target_table TEXT,
  target_id INTEGER,
  changes JSONB,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS action TEXT;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS target_table TEXT;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS target_id INTEGER;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS changes JSONB;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS timestamp TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_patients_country_city ON patients_anonymized(country, city);
CREATE INDEX IF NOT EXISTS idx_patients_created_at ON patients_anonymized(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
`;

async function ensureSchema() {
  if (!globalThis.__combinaSchemaPromiseV31) {
    globalThis.__combinaSchemaPromiseV31 = getPool().query(schemaSql).then(() => undefined).catch((error) => {
      globalThis.__combinaSchemaPromiseV31 = undefined;
      throw error;
    });
  }
  return globalThis.__combinaSchemaPromiseV31;
}

function cleanPrefix(value, fallback) {
  const normalized = String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  return (normalized || fallback).slice(0, 3).padEnd(3, 'X');
}

function requiredText(body, key, label, min = 1, max = 200) {
  const value = String(body[key] ?? '').trim();
  if (value.length < min) throw Object.assign(new Error(`${label} es obligatorio.`), { code: 'VALIDATION_ERROR' });
  if (value.length > max) throw Object.assign(new Error(`${label} supera la longitud permitida.`), { code: 'VALIDATION_ERROR' });
  return value;
}

function parsePatient(body) {
  if (String(body.website || '')) throw Object.assign(new Error('Solicitud inválida.'), { code: 'VALIDATION_ERROR' });

  const country = requiredText(body, 'country', 'El país', 2, 100);
  const city = requiredText(body, 'city', 'La ciudad', 2, 100);
  const sexAtBirth = requiredText(body, 'sexAtBirth', 'El sexo al nacer', 1, 50);
  const ibdType = requiredText(body, 'ibdType', 'El diagnóstico de EII', 1, 100);
  const fechaNacimiento = requiredText(body, 'fechaNacimiento', 'La fecha de nacimiento', 10, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaNacimiento)) {
    throw Object.assign(new Error('Fecha de nacimiento inválida.'), { code: 'VALIDATION_ERROR' });
  }
  const birthDate = new Date(`${fechaNacimiento}T00:00:00Z`);
  const currentYear = new Date().getUTCFullYear();
  if (Number.isNaN(birthDate.getTime()) || birthDate.getUTCFullYear() < 1900 || birthDate.getUTCFullYear() > currentYear) {
    throw Object.assign(new Error('Fecha de nacimiento fuera de rango.'), { code: 'VALIDATION_ERROR' });
  }

  const edadDiagnostico = Number(body.edadDiagnostico);
  if (!Number.isInteger(edadDiagnostico) || edadDiagnostico < 0 || edadDiagnostico > 120) {
    throw Object.assign(new Error('Edad al diagnóstico inválida.'), { code: 'VALIDATION_ERROR' });
  }

  const tipoIdentificacion = requiredText(body, 'tipoIdentificacion', 'El tipo de identificación', 1, 50);
  const numeroIdentificacion = requiredText(body, 'numeroIdentificacion', 'La identificación', 3, 100);
  requiredText(body, 'institucion', 'La institución', 2, 200);
  requiredText(body, 'medicoResponsable', 'El nombre del médico', 2, 200);

  const excluded = new Set([
    'country', 'city', 'sexAtBirth', 'ibdType', 'fechaNacimiento', 'edadDiagnostico',
    'tipoIdentificacion', 'numeroIdentificacion', 'website',
  ]);
  const clinicalData = Object.fromEntries(Object.entries(body).filter(([key]) => !excluded.has(key)));

  return {
    country,
    city,
    sexAtBirth,
    ibdType,
    fechaNacimiento,
    edadDiagnostico,
    tipoIdentificacion,
    numeroIdentificacion,
    clinicalData,
  };
}

function identityFingerprint(input) {
  const canonical = [
    input.country.toUpperCase(),
    input.tipoIdentificacion.toUpperCase(),
    input.numeroIdentificacion.replace(/\s+/g, '').toUpperCase(),
  ].join(':');
  return crypto.createHmac('sha256', appSecret()).update(canonical).digest('hex').toUpperCase();
}

async function registerPatient(input) {
  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const fingerprint = identityFingerprint(input);
    const code = `${cleanPrefix(input.country, 'UNK')}-${cleanPrefix(input.city, 'UNK')}-${fingerprint.slice(0, 12)}`;
    const yearOfBirth = Number(input.fechaNacimiento.slice(0, 4));
    const diagnosisYear = yearOfBirth + input.edadDiagnostico;

    const existing = await client.query(
      'SELECT patient_code FROM patients_anonymized WHERE identity_fingerprint = $1 LIMIT 1',
      [fingerprint],
    );
    if (existing.rowCount) throw Object.assign(new Error('Este paciente ya fue registrado previamente.'), { code: 'DUPLICATE_PATIENT' });

    const inserted = await client.query(
      `INSERT INTO patients_anonymized
       (patient_code, identity_fingerprint, year_of_birth, sex_at_birth, country, city, clinical_data)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
       RETURNING id, patient_code`,
      [code, fingerprint, yearOfBirth, input.sexAtBirth, input.country, input.city, JSON.stringify(input.clinicalData)],
    );
    const patient = inserted.rows[0];

    await client.query(
      `INSERT INTO diagnoses (patient_id, ibd_type, diagnosis_year, age_at_diagnosis)
       VALUES ($1, $2, $3, $4)`,
      [patient.id, input.ibdType, diagnosisYear, input.edadDiagnostico],
    );
    await client.query(
      `INSERT INTO audit_logs (action, target_table, target_id, changes)
       VALUES ('PUBLIC_CREATE_PATIENT', 'patients_anonymized', $1, $2::jsonb)`,
      [patient.id, JSON.stringify({ country: input.country, city: input.city, ibdType: input.ibdType })],
    );
    await client.query('COMMIT');
    return patient.patient_code;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

async function listPatients() {
  await ensureSchema();
  const result = await getPool().query(`
    SELECT p.id, p.patient_code AS code, p.country, p.city, p.year_of_birth,
           p.sex_at_birth, d.ibd_type, d.diagnosis_year, p.clinical_data, p.created_at
    FROM patients_anonymized p
    LEFT JOIN diagnoses d ON d.patient_id = p.id
    ORDER BY p.created_at DESC
  `);
  return result.rows.map((row) => ({
    id: row.id,
    code: row.code,
    country: row.country,
    city: row.city,
    yearOfBirth: row.year_of_birth,
    sexAtBirth: row.sex_at_birth,
    ibdType: row.ibd_type,
    diagnosisYear: row.diagnosis_year,
    clinicalData: row.clinical_data,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

async function deletePatient(id) {
  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const deleted = await client.query('DELETE FROM patients_anonymized WHERE id = $1 RETURNING id', [id]);
    if (!deleted.rowCount) {
      await client.query('ROLLBACK');
      return false;
    }
    await client.query(
      `INSERT INTO audit_logs (action, target_table, target_id, changes)
       VALUES ('ADMIN_DELETE_PATIENT', 'patients_anonymized', $1, $2::jsonb)`,
      [id, JSON.stringify({ deletedAt: new Date().toISOString() })],
    );
    await client.query('COMMIT');
    return true;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

async function dashboardStats() {
  const patients = await listPatients();
  let crohns = 0;
  let uc = 0;
  let unclassified = 0;
  let surgeries = 0;
  const countries = new Map();
  const ageBuckets = { '< 18': 0, '18-29': 0, '30-45': 0, '46-60': 0, '> 60': 0 };
  const genderBuckets = { Masculino: 0, Femenino: 0, Otro: 0 };
  const therapyMap = new Map();
  const currentYear = new Date().getFullYear();

  for (const patient of patients) {
    const diagnosis = String(patient.ibdType || '').toLowerCase();
    if (diagnosis.includes('crohn')) crohns += 1;
    else if (diagnosis.includes('colitis ulcerativa')) uc += 1;
    else unclassified += 1;

    if (patient.country) countries.set(patient.country, (countries.get(patient.country) || 0) + 1);
    if (patient.sexAtBirth === 'Masculino') genderBuckets.Masculino += 1;
    else if (patient.sexAtBirth === 'Femenino') genderBuckets.Femenino += 1;
    else if (patient.sexAtBirth) genderBuckets.Otro += 1;

    if (patient.yearOfBirth) {
      const age = currentYear - patient.yearOfBirth;
      if (age < 18) ageBuckets['< 18'] += 1;
      else if (age <= 29) ageBuckets['18-29'] += 1;
      else if (age <= 45) ageBuckets['30-45'] += 1;
      else if (age <= 60) ageBuckets['46-60'] += 1;
      else ageBuckets['> 60'] += 1;
    }

    const clinical = patient.clinicalData || {};
    if (clinical.cirugiaPrevia === 'Sí') surgeries += 1;
    if (typeof clinical.esquemaMecanismo === 'string' && clinical.esquemaMecanismo) {
      therapyMap.set(clinical.esquemaMecanismo, (therapyMap.get(clinical.esquemaMecanismo) || 0) + 1);
    }
  }

  return {
    totalPatients: patients.length,
    crohns,
    uc,
    unclassified,
    countries: countries.size,
    countryData: Array.from(countries, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
    surgeries,
    ageData: Object.entries(ageBuckets).map(([age, count]) => ({ age, count })),
    genderData: Object.entries(genderBuckets).filter(([, value]) => value > 0).map(([name, value]) => ({ name, value })),
    therapyData: Array.from(therapyMap, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 5),
    monthlyGrowth: patients.length ? '+1%' : '0%',
  };
}

function classifyError(error) {
  if (error?.isConfigurationError) return { status: 503, code: error.code, message: error.message };
  if (error?.code === 'VALIDATION_ERROR') return { status: 400, code: error.code, message: error.message };
  if (error?.code === 'PAYLOAD_TOO_LARGE') return { status: 413, code: error.code, message: error.message };
  if (error?.code === 'DUPLICATE_PATIENT' || error?.code === '23505') {
    return { status: 409, code: 'DUPLICATE_PATIENT', message: 'Este paciente ya fue registrado previamente.' };
  }
  if (['ENOTFOUND', 'ECONNREFUSED', 'ETIMEDOUT', '57P01'].includes(error?.code)) {
    return { status: 503, code: 'DATABASE_CONNECTION_ERROR', message: 'No fue posible conectarse con la base de datos. Revise DATABASE_URL en Vercel.' };
  }
  if (['42P01', '42703'].includes(error?.code)) {
    return { status: 503, code: 'DATABASE_SCHEMA_ERROR', message: 'La base de datos está conectada, pero su estructura requiere actualización.' };
  }
  return { status: 500, code: 'DATABASE_OPERATION_ERROR', message: 'La operación no pudo completarse en la base de datos.' };
}

async function databaseStatus() {
  await ensureSchema();
  const result = await getPool().query('SELECT COUNT(*)::int AS count FROM patients_anonymized');
  return { status: 'ready', patients: Number(result.rows[0]?.count || 0) };
}

export default async function handler(req, res) {
  const action = String(getQuery(req, 'action') || 'health').trim().toLowerCase();

  try {
    if (action === 'health') {
      if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
      return sendJson(res, 200, {
        status: 'ok',
        service: 'combina-latam-api',
        version: '3.1.0',
        timestamp: new Date().toISOString(),
      });
    }

    if (action === 'ready') {
      if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
      const configuration = {
        databaseUrl: hasDatabaseUrl(),
        adminEmail: Boolean(adminEmail()),
        adminPassword: true,
        appSecret: true,
      };
      try { adminPassword(); } catch { configuration.adminPassword = false; }
      try { appSecret(); } catch { configuration.appSecret = false; }
      try {
        const database = await databaseStatus();
        return sendJson(res, 200, { status: 'ready', configuration, database });
      } catch (error) {
        const classified = classifyError(error);
        return sendJson(res, classified.status, {
          status: 'unavailable',
          code: classified.code,
          error: classified.message,
          configuration,
        });
      }
    }

    if (action === 'dashboard-stats') {
      if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
      return sendJson(res, 200, await dashboardStats());
    }

    if (action === 'register-patient') {
      if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
      const input = parsePatient(await readBody(req));
      const code = await registerPatient(input);
      return sendJson(res, 201, { success: true, code });
    }

    if (action === 'login') {
      if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!email || !password) return sendJson(res, 400, { error: 'Ingrese el correo y la contraseña.', code: 'MISSING_CREDENTIALS' });
      if (!safeEqual(email, adminEmail()) || !safeEqual(password, adminPassword())) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        return sendJson(res, 401, { error: 'Correo o contraseña incorrectos.', code: 'INVALID_CREDENTIALS' });
      }
      setSessionCookie(req, res, createSessionToken(adminEmail()));
      return sendJson(res, 200, { authenticated: true, email: adminEmail(), role: 'ADMIN' });
    }

    if (action === 'session') {
      if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
      try {
        const session = getSession(req);
        return sendJson(res, 200, session
          ? { authenticated: true, email: session.email, role: 'ADMIN' }
          : { authenticated: false });
      } catch (error) {
        return sendJson(res, 200, { authenticated: false, configurationError: error.message });
      }
    }

    if (action === 'logout') {
      if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
      clearSessionCookie(req, res);
      return sendJson(res, 200, { success: true });
    }

    if (action === 'admin-patients') {
      if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
      if (!requireAdmin(req, res)) return;
      return sendJson(res, 200, await listPatients());
    }

    if (action === 'admin-delete-patient') {
      if (req.method !== 'DELETE') return methodNotAllowed(res, ['DELETE']);
      if (!requireAdmin(req, res)) return;
      const id = Number(getQuery(req, 'id'));
      if (!Number.isInteger(id) || id <= 0) return sendJson(res, 400, { error: 'Identificador inválido.', code: 'INVALID_ID' });
      const deleted = await deletePatient(id);
      return deleted
        ? sendJson(res, 200, { success: true })
        : sendJson(res, 404, { error: 'Registro no encontrado.', code: 'NOT_FOUND' });
    }

    return sendJson(res, 404, { error: 'Acción de API no encontrada.', code: 'API_ACTION_NOT_FOUND' });
  } catch (error) {
    console.error('COMBINA-LATAM API error:', { action, code: error?.code, message: error?.message });
    const classified = classifyError(error);
    return sendJson(res, classified.status, { error: classified.message, code: classified.code });
  }
}
