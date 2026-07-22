import type { ApiRequest, ApiResponse } from '../src/server/http.ts';
import { readJsonBody, sendJson, sendMethodNotAllowed } from '../src/server/http.ts';
import { classifyDatabaseError, registerPatient } from '../src/server/database.ts';
import { parsePatientPayload } from '../src/server/validation.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') return sendMethodNotAllowed(res, ['POST']);

  try {
    const body = await readJsonBody(req);
    const parsed = parsePatientPayload(body);
    if (!parsed.success) {
      return sendJson(res, 400, {
        error: parsed.message,
        code: 'VALIDATION_ERROR',
        details: parsed.details,
      });
    }

    const result = await registerPatient(parsed.data);
    return sendJson(res, 201, { success: true, code: result.code });
  } catch (error) {
    console.error('Patient registration failed:', error);
    const classified = classifyDatabaseError(error);
    return sendJson(res, classified.status, { error: classified.message, code: classified.code });
  }
}
