import type { ApiRequest, ApiResponse } from '../../src/server/http.ts';
import { sendJson, sendMethodNotAllowed } from '../../src/server/http.ts';
import { getAdminSession } from '../../src/server/admin-session.ts';
import { classifyDatabaseError, listPatients } from '../../src/server/database.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') return sendMethodNotAllowed(res, ['GET']);

  try {
    if (!getAdminSession(req)) {
      return sendJson(res, 401, { error: 'Sesión administrativa no válida.', code: 'UNAUTHORIZED' });
    }
    const patients = await listPatients();
    return sendJson(res, 200, patients);
  } catch (error) {
    console.error('Admin patient list failed:', error);
    const classified = classifyDatabaseError(error);
    return sendJson(res, classified.status, { error: classified.message, code: classified.code });
  }
}
