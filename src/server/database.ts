import crypto from 'node:crypto';
import pg from 'pg';
import { ConfigurationError, getAppSecret, getDatabaseUrl } from './config.ts';

export type PatientRecord = {
  id: number;
  code: string;
  country: string | null;
  city: string | null;
  yearOfBirth: number | null;
  sexAtBirth: string | null;
  ibdType: string | null;
  diagnosisYear: number | null;
  clinicalData: Record<string, unknown> | null;
  createdAt: string;
};

type RegistrationInput = {
  country: string;
  city: string;
  sexAtBirth: string;
  ibdType: string;
  fechaNacimiento: string;
  edadDiagnostico: number;
  tipoIdentificacion: string;
  numeroIdentificacion: string;
  clinicalData: Record<string, unknown>;
};

declare global {
  // eslint-disable-next-line no-var
  var __combinaPoolV2: pg.Pool | undefined;
  // eslint-disable-next-line no-var
  var __combinaSchemaPromiseV2: Promise<void> | undefined;
}

function getPool(): pg.Pool {
  if (!globalThis.__combinaPoolV2) {
    const isProduction = Boolean(process.env.VERCEL) || process.env.NODE_ENV === 'production';
    globalThis.__combinaPoolV2 = new pg.Pool({
      connectionString: getDatabaseUrl(),
      ssl: process.env.DATABASE_SSL === 'false' ? false : isProduction ? { rejectUnauthorized: false } : undefined,
      max: Number(process.env.DATABASE_POOL_MAX || 3),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
    });
    globalThis.__combinaPoolV2.on('error', (error) => {
      console.error('Unexpected PostgreSQL pool error:', error);
    });
  }
  return globalThis.__combinaPoolV2;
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
CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_identity_fingerprint
  ON patients_anonymized(identity_fingerprint);

CREATE TABLE IF NOT EXISTS diagnoses (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL UNIQUE REFERENCES patients_anonymized(id) ON DELETE CASCADE,
  ibd_type TEXT,
  diagnosis_year INTEGER,
  age_at_diagnosis INTEGER
);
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

export async function ensureDatabaseSchema(): Promise<void> {
  if (!globalThis.__combinaSchemaPromiseV2) {
    globalThis.__combinaSchemaPromiseV2 = (async () => {
      const pool = getPool();
      await pool.query(schemaSql);
    })().catch((error) => {
      globalThis.__combinaSchemaPromiseV2 = undefined;
      throw error;
    });
  }
  return globalThis.__combinaSchemaPromiseV2;
}

function cleanPrefix(value: string, fallback: string): string {
  const normalized = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  return (normalized || fallback).slice(0, 3).padEnd(3, 'X');
}

function createIdentityFingerprint(input: RegistrationInput): string {
  const canonical = [
    input.country.trim().toUpperCase(),
    input.tipoIdentificacion.trim().toUpperCase(),
    input.numeroIdentificacion.replace(/\s+/g, '').trim().toUpperCase(),
  ].join(':');
  return crypto.createHmac('sha256', getAppSecret()).update(canonical).digest('hex').toUpperCase();
}

export async function registerPatient(input: RegistrationInput): Promise<{ code: string }> {
  await ensureDatabaseSchema();
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const fingerprint = createIdentityFingerprint(input);
    const code = `${cleanPrefix(input.country, 'UNK')}-${cleanPrefix(input.city, 'UNK')}-${fingerprint.slice(0, 12)}`;
    const yearOfBirth = Number(input.fechaNacimiento.slice(0, 4));
    const diagnosisYear = yearOfBirth + input.edadDiagnostico;

    const existing = await client.query<{ patient_code: string }>(
      'SELECT patient_code FROM patients_anonymized WHERE identity_fingerprint = $1 LIMIT 1',
      [fingerprint],
    );
    if (existing.rowCount) {
      const error = new Error('Ya existe un registro para este paciente.') as Error & { code?: string; patientCode?: string };
      error.code = 'DUPLICATE_PATIENT';
      error.patientCode = existing.rows[0].patient_code;
      throw error;
    }

    const patientInsert = await client.query<{ id: number; patient_code: string }>(
      `INSERT INTO patients_anonymized
        (patient_code, identity_fingerprint, year_of_birth, sex_at_birth, country, city, clinical_data)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
       RETURNING id, patient_code`,
      [
        code,
        fingerprint,
        yearOfBirth,
        input.sexAtBirth,
        input.country,
        input.city,
        JSON.stringify(input.clinicalData),
      ],
    );

    const patient = patientInsert.rows[0];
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
    return { code: patient.patient_code };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

export async function listPatients(): Promise<PatientRecord[]> {
  await ensureDatabaseSchema();
  const result = await getPool().query<{
    id: number;
    code: string;
    country: string | null;
    city: string | null;
    year_of_birth: number | null;
    sex_at_birth: string | null;
    ibd_type: string | null;
    diagnosis_year: number | null;
    clinical_data: Record<string, unknown> | null;
    created_at: Date | string;
  }>(`
    SELECT
      p.id,
      p.patient_code AS code,
      p.country,
      p.city,
      p.year_of_birth,
      p.sex_at_birth,
      d.ibd_type,
      d.diagnosis_year,
      p.clinical_data,
      p.created_at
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

export async function deletePatient(patientId: number): Promise<boolean> {
  await ensureDatabaseSchema();
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const deleted = await client.query('DELETE FROM patients_anonymized WHERE id = $1 RETURNING id', [patientId]);
    if (!deleted.rowCount) {
      await client.query('ROLLBACK');
      return false;
    }
    await client.query(
      `INSERT INTO audit_logs (action, target_table, target_id, changes)
       VALUES ('ADMIN_DELETE_PATIENT', 'patients_anonymized', $1, $2::jsonb)`,
      [patientId, JSON.stringify({ deletedAt: new Date().toISOString() })],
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

export async function getDashboardStats(): Promise<Record<string, unknown>> {
  const patients = await listPatients();
  let crohns = 0;
  let uc = 0;
  let unclassified = 0;
  let surgeries = 0;
  const countries = new Map<string, number>();
  const ageBuckets: Record<string, number> = { '< 18': 0, '18-29': 0, '30-45': 0, '46-60': 0, '> 60': 0 };
  const genderBuckets: Record<string, number> = { Masculino: 0, Femenino: 0, Otro: 0 };
  const therapyMap = new Map<string, number>();
  const currentYear = new Date().getFullYear();

  for (const patient of patients) {
    const diagnosis = (patient.ibdType || '').toLowerCase();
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
    const therapy = typeof clinical.esquemaMecanismo === 'string' ? clinical.esquemaMecanismo : '';
    if (therapy) therapyMap.set(therapy, (therapyMap.get(therapy) || 0) + 1);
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
    genderData: Object.entries(genderBuckets)
      .filter(([, value]) => value > 0)
      .map(([name, value]) => ({ name, value })),
    therapyData: Array.from(therapyMap, ([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5),
    monthlyGrowth: patients.length > 0 ? '+1%' : '0%',
  };
}

export async function getDatabaseStatus(): Promise<{ status: 'ready'; patients: number }> {
  await ensureDatabaseSchema();
  const result = await getPool().query<{ count: string }>('SELECT COUNT(*)::text AS count FROM patients_anonymized');
  return { status: 'ready', patients: Number(result.rows[0]?.count || 0) };
}

export function classifyDatabaseError(error: unknown): { status: number; code: string; message: string } {
  if (error instanceof ConfigurationError) {
    return { status: 503, code: error.code, message: error.message };
  }

  const dbError = error as { code?: string; message?: string };
  if (dbError.code === 'DUPLICATE_PATIENT' || dbError.code === '23505') {
    return { status: 409, code: 'DUPLICATE_PATIENT', message: 'Este paciente ya fue registrado previamente.' };
  }
  if (dbError.code === '42P01' || dbError.code === '42703') {
    return {
      status: 503,
      code: 'DATABASE_SCHEMA_ERROR',
      message: 'La base de datos está conectada, pero su estructura requiere actualización.',
    };
  }
  if (dbError.code === 'ENOTFOUND' || dbError.code === 'ECONNREFUSED' || dbError.code === 'ETIMEDOUT') {
    return {
      status: 503,
      code: 'DATABASE_CONNECTION_ERROR',
      message: 'No fue posible conectarse con la base de datos. Revise DATABASE_URL en Vercel.',
    };
  }

  return {
    status: 500,
    code: 'DATABASE_OPERATION_ERROR',
    message: 'Ocurrió un error al guardar o consultar la base de datos.',
  };
}
