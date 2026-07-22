BEGIN;

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'GUEST',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT,
  country TEXT,
  institution TEXT,
  specialty TEXT
);

CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS countries (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS cities (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  country_id INTEGER REFERENCES countries(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS institutions (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  city_id INTEGER REFERENCES cities(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS investigators (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  institution_id INTEGER REFERENCES institutions(id) ON DELETE SET NULL,
  investigator_code TEXT
);

CREATE TABLE IF NOT EXISTS patients_anonymized (
  id SERIAL PRIMARY KEY,
  patient_code TEXT NOT NULL UNIQUE,
  identity_fingerprint TEXT NOT NULL UNIQUE,
  initials TEXT,
  year_of_birth INTEGER,
  sex_at_birth TEXT,
  country TEXT,
  city TEXT,
  insurance_type TEXT,
  clinical_data JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS registrations (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients_anonymized(id) ON DELETE CASCADE,
  investigator_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  registration_date TIMESTAMP DEFAULT NOW(),
  status TEXT DEFAULT 'DRAFT',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS diagnoses (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL UNIQUE REFERENCES patients_anonymized(id) ON DELETE CASCADE,
  ibd_type TEXT,
  diagnosis_year INTEGER,
  age_at_diagnosis INTEGER,
  evolution_time INTEGER,
  diagnostic_method TEXT,
  location TEXT,
  behavior TEXT,
  montreal_classification TEXT,
  disease_extension TEXT,
  clinical_activity TEXT,
  endoscopic_activity TEXT,
  extraintestinal_manifestations TEXT,
  family_history_ibd BOOLEAN
);

CREATE TABLE IF NOT EXISTS clinical_history (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL UNIQUE REFERENCES patients_anonymized(id) ON DELETE CASCADE,
  smoking TEXT,
  comorbidities TEXT,
  cancer_or_dysplasia BOOLEAN
);

CREATE TABLE IF NOT EXISTS hospitalizations (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients_anonymized(id) ON DELETE CASCADE,
  had_hospitalization BOOLEAN,
  number_of_hospitalizations INTEGER,
  er_visits INTEGER,
  absenteeism BOOLEAN
);

CREATE TABLE IF NOT EXISTS surgeries (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients_anonymized(id) ON DELETE CASCADE,
  had_surgery BOOLEAN,
  surgery_type TEXT,
  ostomy BOOLEAN,
  complications TEXT
);

CREATE TABLE IF NOT EXISTS treatments (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients_anonymized(id) ON DELETE CASCADE,
  treatment_type TEXT,
  previous_use BOOLEAN,
  current_use BOOLEAN,
  start_date TIMESTAMP,
  suspension_reason TEXT,
  response TEXT,
  loss_of_response BOOLEAN,
  adverse_event BOOLEAN,
  intolerance BOOLEAN
);

CREATE TABLE IF NOT EXISTS followups (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients_anonymized(id) ON DELETE CASCADE,
  current_state TEXT,
  clinical_remission BOOLEAN,
  endoscopic_remission BOOLEAN,
  fecal_calprotectin TEXT,
  crp TEXT,
  hemoglobin TEXT,
  endoscopic_evaluation TEXT,
  imaging_evaluation TEXT,
  adherence TEXT,
  qol TEXT,
  last_followup_date TIMESTAMP
);

CREATE TABLE IF NOT EXISTS consent_records (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients_anonymized(id) ON DELETE CASCADE,
  investigator_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  consent_granted BOOLEAN,
  consent_date TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS form_drafts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  form_data JSONB,
  last_updated TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  action TEXT,
  target_table TEXT,
  target_id INTEGER,
  changes JSONB,
  timestamp TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dashboard_views (
  id SERIAL PRIMARY KEY,
  name TEXT,
  description TEXT
);

CREATE TABLE IF NOT EXISTS catalog_options (
  id SERIAL PRIMARY KEY,
  category TEXT,
  value TEXT,
  label TEXT
);

CREATE INDEX IF NOT EXISTS idx_registrations_investigator_id ON registrations(investigator_id);
CREATE INDEX IF NOT EXISTS idx_registrations_patient_id ON registrations(patient_id);
CREATE INDEX IF NOT EXISTS idx_patients_country_city ON patients_anonymized(country, city);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);

COMMIT;
