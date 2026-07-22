-- COMBINA-LATAM v3.1
-- Este script es opcional: la aplicación crea y ajusta estas tablas automáticamente.

BEGIN;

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
CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_patient_code
  ON patients_anonymized(patient_code);
CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_identity_fingerprint
  ON patients_anonymized(identity_fingerprint);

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

COMMIT;
