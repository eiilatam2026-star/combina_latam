import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, getPool } from '../db/index.ts';
import {
  auditLogs,
  clinicalHistory,
  consentRecords,
  diagnoses,
  followups,
  hospitalizations,
  patientsAnonymized,
  registrations,
  surgeries,
  treatments,
  users,
} from '../db/schema.ts';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

const normalizeEmail = (email?: string | null) => email?.trim().toLowerCase() || '';
const parseList = (value?: string) =>
  new Set(
    (value || '')
      .split(',')
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean),
  );

const adminEmails = () => parseList(process.env.ADMIN_EMAILS);
const allowedEmails = () => parseList(process.env.ALLOWED_EMAILS);
const allowedDomains = () => parseList(process.env.ALLOWED_EMAIL_DOMAINS);

function isAdminEmail(email?: string | null): boolean {
  return adminEmails().has(normalizeEmail(email));
}

function isAuthorizedEmail(email?: string | null): boolean {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;
  if (isAdminEmail(normalized)) return true;

  const emails = allowedEmails();
  const domains = allowedDomains();
  if (emails.size === 0 && domains.size === 0) return true;

  const domain = normalized.split('@')[1] || '';
  return emails.has(normalized) || domains.has(domain);
}

function requireAuthorized(req: AuthRequest, res: Response, next: NextFunction) {
  if (!isAuthorizedEmail(req.user?.email)) {
    return res.status(403).json({ error: 'Usuario no autorizado para registrar información.' });
  }
  next();
}

function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!isAdminEmail(req.user?.email)) {
    return res.status(403).json({ error: 'No autorizado.' });
  }
  next();
}

function cleanPrefix(value: unknown, fallback: string): string {
  const normalized = String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  return (normalized || fallback).slice(0, 3).padEnd(3, 'X');
}

function getPatientSecret(): string {
  const secret = process.env.PATIENT_HASH_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error('PATIENT_HASH_SECRET must contain at least 32 characters.');
  }
  return secret;
}

function createPatientFingerprint(input: {
  country?: string;
  identificationType?: string;
  identificationNumber?: string;
}): string {
  const identificationNumber = input.identificationNumber?.trim();
  if (!identificationNumber) {
    return crypto.randomBytes(32).toString('hex').toUpperCase();
  }

  const canonicalValue = [
    input.country?.trim().toUpperCase() || 'UNK',
    input.identificationType?.trim().toUpperCase() || 'UNKNOWN',
    identificationNumber.replace(/\s+/g, '').toUpperCase(),
  ].join(':');

  return crypto
    .createHmac('sha256', getPatientSecret())
    .update(canonicalValue)
    .digest('hex')
    .toUpperCase();
}

const patientPayloadSchema = z
  .object({
    country: z.string().trim().min(2, 'El país es obligatorio.').max(100),
    city: z.string().trim().min(2, 'La ciudad es obligatoria.').max(100),
    sexAtBirth: z.string().trim().min(1, 'El sexo al nacer es obligatorio.').max(50),
    ibdType: z.string().trim().min(1, 'El diagnóstico de EII es obligatorio.').max(100),
    fechaNacimiento: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha de nacimiento inválida.')
      .refine((value) => {
        const date = new Date(`${value}T00:00:00Z`);
        const currentYear = new Date().getUTCFullYear();
        return !Number.isNaN(date.getTime()) && date.getUTCFullYear() >= 1900 && date.getUTCFullYear() <= currentYear;
      }, 'Fecha de nacimiento fuera de rango.'),
    edadDiagnostico: z.coerce.number().int().min(0).max(120),
    tipoIdentificacion: z.string().trim().min(1, 'El tipo de identificación es obligatorio.').max(50),
    numeroIdentificacion: z.string().trim().min(3, 'La identificación es obligatoria.').max(100),
  })
  .passthrough();

function parseAge(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 120 ? parsed : null;
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'combina-latam-api' });
});

app.get('/api/ready', async (_req, res) => {
  try {
    await getPool().query('select 1 as ok');
    res.json({ status: 'ready' });
  } catch (error) {
    console.error('Readiness check failed:', error);
    res.status(503).json({ status: 'unavailable', error: 'Database connection failed.' });
  }
});

app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'No user.' });

    const email = normalizeEmail(req.user.email);
    if (!isAuthorizedEmail(email)) {
      return res.status(403).json({ error: 'Este correo no está autorizado para acceder al registro.' });
    }

    const role = isAdminEmail(email) ? 'ADMIN' : 'INVESTIGATOR';
    const db = getDb();
    const [user] = await db
      .insert(users)
      .values({ uid: req.user.uid, email, role })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, role },
      })
      .returning({ id: users.id, email: users.email, role: users.role });

    res.json({ ...user, authorized: true });
  } catch (error) {
    console.error('User synchronization failed:', error);
    res.status(500).json({ error: 'No fue posible sincronizar el usuario.' });
  }
});

app.post('/api/patients', requireAuth, requireAuthorized, async (req: AuthRequest, res) => {
  const parsed = patientPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Datos de registro inválidos.',
      details: parsed.error.flatten(),
    });
  }

  try {
    if (!req.user) return res.status(401).json({ error: 'No user.' });

    const {
      country,
      city,
      sexAtBirth,
      ibdType,
      fechaNacimiento,
      edadDiagnostico,
      tipoIdentificacion,
      numeroIdentificacion,
      ...clinicalData
    } = parsed.data;

    const yearOfBirth = Number(fechaNacimiento.slice(0, 4));
    const ageAtDiagnosis = parseAge(edadDiagnostico);
    const diagnosisYear = ageAtDiagnosis === null ? null : yearOfBirth + ageAtDiagnosis;
    const identityFingerprint = createPatientFingerprint({
      country,
      identificationType: tipoIdentificacion,
      identificationNumber: numeroIdentificacion,
    });
    const patientCode = `${cleanPrefix(country, 'UNK')}-${cleanPrefix(city, 'UNK')}-${identityFingerprint.slice(0, 12)}`;

    const db = getDb();
    const result = await db.transaction(async (tx) => {
      const [investigator] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.uid, req.user!.uid))
        .limit(1);

      if (!investigator) {
        throw new Error('El usuario no está sincronizado. Cierre sesión e ingrese nuevamente.');
      }

      const [patient] = await tx
        .insert(patientsAnonymized)
        .values({
          patientCode,
          identityFingerprint,
          country,
          city,
          yearOfBirth,
          sexAtBirth,
          clinicalData,
        })
        .returning({ id: patientsAnonymized.id, code: patientsAnonymized.patientCode });

      await tx.insert(diagnoses).values({
        patientId: patient.id,
        ibdType,
        diagnosisYear,
        ageAtDiagnosis,
      });

      await tx.insert(registrations).values({
        patientId: patient.id,
        investigatorId: investigator.id,
        status: 'SUBMITTED',
      });

      await tx.insert(auditLogs).values({
        userId: investigator.id,
        action: 'CREATE_PATIENT',
        targetTable: 'patients_anonymized',
        targetId: patient.id,
        changes: { country, city, ibdType },
      });

      return patient;
    });

    res.status(201).json({ success: true, code: result.code });
  } catch (error: any) {
    console.error('Patient registration failed:', error);
    if (error?.code === '23505') {
      return res.status(409).json({
        error: 'Ya existe un registro con el mismo código seudonimizado. Verifique el paciente.',
      });
    }
    res.status(500).json({ error: error?.message || 'Error al registrar el paciente.' });
  }
});

app.get('/api/my-patients', requireAuth, requireAuthorized, async (req: AuthRequest, res) => {
  try {
    if (!req.user) return res.status(401).json({ error: 'No user.' });
    const db = getDb();
    const [dbUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.uid, req.user.uid))
      .limit(1);

    if (!dbUser) return res.json([]);

    const records = await db
      .select({
        id: patientsAnonymized.id,
        code: patientsAnonymized.patientCode,
        country: patientsAnonymized.country,
        city: patientsAnonymized.city,
        ibdType: diagnoses.ibdType,
        createdAt: patientsAnonymized.createdAt,
      })
      .from(patientsAnonymized)
      .innerJoin(registrations, eq(patientsAnonymized.id, registrations.patientId))
      .leftJoin(diagnoses, eq(patientsAnonymized.id, diagnoses.patientId))
      .where(eq(registrations.investigatorId, dbUser.id));

    res.json(records);
  } catch (error) {
    console.error('Fetching investigator records failed:', error);
    res.status(500).json({ error: 'Error consultando los registros.' });
  }
});

app.get('/api/admin/patients', requireAuth, requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const db = getDb();
    const records = await db
      .select({
        id: patientsAnonymized.id,
        code: patientsAnonymized.patientCode,
        country: patientsAnonymized.country,
        city: patientsAnonymized.city,
        yearOfBirth: patientsAnonymized.yearOfBirth,
        sexAtBirth: patientsAnonymized.sexAtBirth,
        ibdType: diagnoses.ibdType,
        diagnosisYear: diagnoses.diagnosisYear,
        createdAt: patientsAnonymized.createdAt,
      })
      .from(patientsAnonymized)
      .leftJoin(diagnoses, eq(patientsAnonymized.id, diagnoses.patientId));

    res.json(records);
  } catch (error) {
    console.error('Admin patient list failed:', error);
    res.status(500).json({ error: 'Error consultando pacientes.' });
  }
});

app.delete('/api/admin/patients/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  const patientId = Number(req.params.id);
  if (!Number.isInteger(patientId) || patientId <= 0) {
    return res.status(400).json({ error: 'Identificador inválido.' });
  }

  try {
    const db = getDb();
    await db.transaction(async (tx) => {
      const [admin] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.uid, req.user!.uid))
        .limit(1);

      await tx.delete(consentRecords).where(eq(consentRecords.patientId, patientId));
      await tx.delete(followups).where(eq(followups.patientId, patientId));
      await tx.delete(treatments).where(eq(treatments.patientId, patientId));
      await tx.delete(surgeries).where(eq(surgeries.patientId, patientId));
      await tx.delete(hospitalizations).where(eq(hospitalizations.patientId, patientId));
      await tx.delete(clinicalHistory).where(eq(clinicalHistory.patientId, patientId));
      await tx.delete(diagnoses).where(eq(diagnoses.patientId, patientId));
      await tx.delete(registrations).where(eq(registrations.patientId, patientId));
      await tx.delete(patientsAnonymized).where(eq(patientsAnonymized.id, patientId));

      if (admin) {
        await tx.insert(auditLogs).values({
          userId: admin.id,
          action: 'DELETE_PATIENT',
          targetTable: 'patients_anonymized',
          targetId: patientId,
        });
      }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Admin patient deletion failed:', error);
    res.status(500).json({ error: 'Error eliminando el paciente.' });
  }
});

app.get('/api/dashboard/stats', async (_req, res) => {
  try {
    const db = getDb();
    const allPatients = await db
      .select({
        id: patientsAnonymized.id,
        country: patientsAnonymized.country,
        sexAtBirth: patientsAnonymized.sexAtBirth,
        yearOfBirth: patientsAnonymized.yearOfBirth,
        clinicalData: patientsAnonymized.clinicalData,
        ibdType: diagnoses.ibdType,
      })
      .from(patientsAnonymized)
      .leftJoin(diagnoses, eq(patientsAnonymized.id, diagnoses.patientId));

    let crohns = 0;
    let uc = 0;
    let unclassified = 0;
    let surgeriesCount = 0;
    const countriesMap = new Map<string, number>();
    const ageBuckets: Record<string, number> = { '< 18': 0, '18-29': 0, '30-45': 0, '46-60': 0, '> 60': 0 };
    const genderBuckets: Record<string, number> = { Masculino: 0, Femenino: 0, Otro: 0 };
    const therapyMap = new Map<string, number>();
    const currentYear = new Date().getFullYear();

    for (const patient of allPatients) {
      if (patient.ibdType === 'Enfermedad de Crohn') crohns += 1;
      else if (patient.ibdType?.toLowerCase() === 'colitis ulcerativa') uc += 1;
      else unclassified += 1;

      if (patient.country) countriesMap.set(patient.country, (countriesMap.get(patient.country) || 0) + 1);
      if (patient.sexAtBirth === 'Masculino') genderBuckets.Masculino += 1;
      else if (patient.sexAtBirth === 'Femenino') genderBuckets.Femenino += 1;
      else genderBuckets.Otro += 1;

      if (patient.yearOfBirth) {
        const age = currentYear - patient.yearOfBirth;
        if (age < 18) ageBuckets['< 18'] += 1;
        else if (age <= 29) ageBuckets['18-29'] += 1;
        else if (age <= 45) ageBuckets['30-45'] += 1;
        else if (age <= 60) ageBuckets['46-60'] += 1;
        else ageBuckets['> 60'] += 1;
      }

      const clinical = (patient.clinicalData || {}) as Record<string, unknown>;
      if (clinical.cirugiaPrevia === 'Sí') surgeriesCount += 1;
      if (typeof clinical.esquemaMecanismo === 'string' && clinical.esquemaMecanismo) {
        therapyMap.set(
          clinical.esquemaMecanismo,
          (therapyMap.get(clinical.esquemaMecanismo) || 0) + 1,
        );
      }
    }

    const countryData = Array.from(countriesMap, ([name, value]) => ({ name, value })).sort(
      (a, b) => b.value - a.value,
    );
    const therapyData = Array.from(therapyMap, ([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    res.json({
      totalPatients: allPatients.length,
      crohns,
      uc,
      unclassified,
      countries: countriesMap.size,
      countryData,
      surgeries: surgeriesCount,
      ageData: Object.entries(ageBuckets).map(([age, count]) => ({ age, count })),
      genderData: Object.entries(genderBuckets)
        .filter(([, value]) => value > 0)
        .map(([name, value]) => ({ name, value })),
      therapyData,
      monthlyGrowth: allPatients.length > 0 ? '+1%' : '0%',
    });
  } catch (error) {
    console.error('Dashboard stats failed:', error);
    res.status(500).json({ error: 'No fue posible consultar las estadísticas.' });
  }
});

app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API route not found.' });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled API error:', error);
  res.status(500).json({ error: 'Error interno del servidor.' });
});

export default app;
