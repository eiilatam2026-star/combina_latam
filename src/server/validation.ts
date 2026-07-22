import { z } from 'zod';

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
    edadDiagnostico: z.coerce.number().int().min(0, 'La edad al diagnóstico no puede ser negativa.').max(120),
    tipoIdentificacion: z.string().trim().min(1, 'El tipo de identificación es obligatorio.').max(50),
    numeroIdentificacion: z.string().trim().min(3, 'La identificación es obligatoria.').max(100),
    institucion: z.string().trim().min(2, 'La institución es obligatoria.').max(200),
    medicoResponsable: z.string().trim().min(2, 'El nombre del médico es obligatorio.').max(200),
    website: z.string().max(0, 'Solicitud inválida.').optional().default(''),
  })
  .passthrough();

export type ParsedPatientPayload = {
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

export function parsePatientPayload(body: Record<string, unknown>):
  | { success: true; data: ParsedPatientPayload }
  | { success: false; message: string; details: unknown } {
  const parsed = patientPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || 'Datos de registro inválidos.',
      details: parsed.error.flatten(),
    };
  }

  const {
    country,
    city,
    sexAtBirth,
    ibdType,
    fechaNacimiento,
    edadDiagnostico,
    tipoIdentificacion,
    numeroIdentificacion,
    website: _website,
    ...clinicalData
  } = parsed.data;

  return {
    success: true,
    data: {
      country,
      city,
      sexAtBirth,
      ibdType,
      fechaNacimiento,
      edadDiagnostico,
      tipoIdentificacion,
      numeroIdentificacion,
      clinicalData,
    },
  };
}
