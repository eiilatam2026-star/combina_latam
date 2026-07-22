import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  jsonb,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  role: text('role').notNull().default('GUEST'), // ADMIN, COORDINATOR, INVESTIGATOR, GUEST
  createdAt: timestamp('created_at').defaultNow(),
});

export const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull().unique(),
  fullName: text('full_name'),
  country: text('country'),
  institution: text('institution'),
  specialty: text('specialty'),
});

export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
});

export const countries = pgTable('countries', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
});

export const cities = pgTable('cities', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  countryId: integer('country_id').references(() => countries.id, { onDelete: 'cascade' }),
});

export const institutions = pgTable('institutions', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  cityId: integer('city_id').references(() => cities.id, { onDelete: 'cascade' }),
});

export const investigators = pgTable('investigators', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  institutionId: integer('institution_id').references(() => institutions.id, { onDelete: 'set null' }),
  investigatorCode: text('investigator_code'),
});

export const patientsAnonymized = pgTable('patients_anonymized', {
  id: serial('id').primaryKey(),
  patientCode: text('patient_code').notNull().unique(), // e.g. COL-BOG-A1B2C3D4E5F6
  identityFingerprint: text('identity_fingerprint').notNull().unique(),
  initials: text('initials'),
  yearOfBirth: integer('year_of_birth'),
  sexAtBirth: text('sex_at_birth'),
  country: text('country'),
  city: text('city'),
  insuranceType: text('insurance_type'),
  clinicalData: jsonb('clinical_data'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const registrations = pgTable('registrations', {
  id: serial('id').primaryKey(),
  patientId: integer('patient_id').references(() => patientsAnonymized.id, { onDelete: 'cascade' }).notNull(),
  investigatorId: integer('investigator_id').references(() => users.id, { onDelete: 'cascade' }).notNull(), // Or investigators table
  registrationDate: timestamp('registration_date').defaultNow(),
  status: text('status').default('DRAFT'), // DRAFT, SUBMITTED
  createdAt: timestamp('created_at').defaultNow(),
});

export const diagnoses = pgTable('diagnoses', {
  id: serial('id').primaryKey(),
  patientId: integer('patient_id').references(() => patientsAnonymized.id, { onDelete: 'cascade' }).notNull().unique(),
  ibdType: text('ibd_type'), // Crohn's, UC, IBD-U
  diagnosisYear: integer('diagnosis_year'),
  ageAtDiagnosis: integer('age_at_diagnosis'),
  evolutionTime: integer('evolution_time'),
  diagnosticMethod: text('diagnostic_method'),
  location: text('location'),
  behavior: text('behavior'),
  montrealClassification: text('montreal_classification'),
  diseaseExtension: text('disease_extension'), // specific for UC
  clinicalActivity: text('clinical_activity'),
  endoscopicActivity: text('endoscopic_activity'),
  extraintestinalManifestations: text('extraintestinal_manifestations'), // Can be stored as JSON or string
  familyHistoryIBD: boolean('family_history_ibd'),
});

export const clinicalHistory = pgTable('clinical_history', {
  id: serial('id').primaryKey(),
  patientId: integer('patient_id').references(() => patientsAnonymized.id, { onDelete: 'cascade' }).notNull().unique(),
  smoking: text('smoking'),
  comorbidities: text('comorbidities'),
  cancerOrDysplasia: boolean('cancer_or_dysplasia'),
});

export const hospitalizations = pgTable('hospitalizations', {
  id: serial('id').primaryKey(),
  patientId: integer('patient_id').references(() => patientsAnonymized.id, { onDelete: 'cascade' }).notNull(),
  hadHospitalization: boolean('had_hospitalization'),
  numberOfHospitalizations: integer('number_of_hospitalizations'),
  erVisits: integer('er_visits'),
  absenteeism: boolean('absenteeism'),
});

export const surgeries = pgTable('surgeries', {
  id: serial('id').primaryKey(),
  patientId: integer('patient_id').references(() => patientsAnonymized.id, { onDelete: 'cascade' }).notNull(),
  hadSurgery: boolean('had_surgery'),
  surgeryType: text('surgery_type'),
  ostomy: boolean('ostomy'),
  complications: text('complications'),
});

export const treatments = pgTable('treatments', {
  id: serial('id').primaryKey(),
  patientId: integer('patient_id').references(() => patientsAnonymized.id, { onDelete: 'cascade' }).notNull(),
  treatmentType: text('treatment_type'), // e.g., 5-ASA, Anti-TNF
  previousUse: boolean('previous_use'),
  currentUse: boolean('current_use'),
  startDate: timestamp('start_date'),
  suspensionReason: text('suspension_reason'),
  response: text('response'),
  lossOfResponse: boolean('loss_of_response'),
  adverseEvent: boolean('adverse_event'),
  intolerance: boolean('intolerance'),
});

export const followups = pgTable('followups', {
  id: serial('id').primaryKey(),
  patientId: integer('patient_id').references(() => patientsAnonymized.id, { onDelete: 'cascade' }).notNull(),
  currentState: text('current_state'),
  clinicalRemission: boolean('clinical_remission'),
  endoscopicRemission: boolean('endoscopic_remission'),
  fecalCalprotectin: text('fecal_calprotectin'),
  crp: text('crp'),
  hemoglobin: text('hemoglobin'),
  endoscopicEvaluation: text('endoscopic_evaluation'),
  imagingEvaluation: text('imaging_evaluation'),
  adherence: text('adherence'),
  qol: text('qol'),
  lastFollowupDate: timestamp('last_followup_date'),
});

export const consentRecords = pgTable('consent_records', {
  id: serial('id').primaryKey(),
  patientId: integer('patient_id').references(() => patientsAnonymized.id, { onDelete: 'cascade' }).notNull(),
  investigatorId: integer('investigator_id').references(() => users.id, { onDelete: 'cascade' }),
  consentGranted: boolean('consent_granted'),
  consentDate: timestamp('consent_date').defaultNow(),
});

export const formDrafts = pgTable('form_drafts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  formData: jsonb('form_data'),
  lastUpdated: timestamp('last_updated').defaultNow(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
  action: text('action'),
  targetTable: text('target_table'),
  targetId: integer('target_id'),
  changes: jsonb('changes'),
  timestamp: timestamp('timestamp').defaultNow(),
});

export const dashboardViews = pgTable('dashboard_views', {
  id: serial('id').primaryKey(),
  name: text('name'),
  description: text('description'),
});

export const catalogOptions = pgTable('catalog_options', {
  id: serial('id').primaryKey(),
  category: text('category'), // e.g. "treatment_types", "ibd_types"
  value: text('value'),
  label: text('label'),
});
