import type { ApiRequest, ApiResponse } from '../../../src/server/http.ts';
import { getQueryValue, sendJson, sendMethodNotAllowed } from '../../../src/server/http.ts';
import { getAdminSession } from '../../../src/server/admin-session.ts';
import { classifyDatabaseError, deletePatient } from '../../../src/server/database.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'DELETE') return sendMethodNotAllowed(res, ['DELETE']);

  try {
    if (!getAdminSession(req)) {
      return sendJson(res, 401, { error: 'Sesión administrativa no válida.', code: 'UNAUTHORIZED' });
    }

    const id = Number(getQueryValue(req, 'id'));
    if (!Number.isInteger(id) || id <= 0) {
      return sendJson(res, 400, { error: 'Identificador inválido.', code: 'INVALID_ID' });
    }

    const deleted = await deletePatient(id);
    if (!deleted) return sendJson(res, 404, { error: 'Registro no encontrado.', code: 'NOT_FOUND' });
    return sendJson(res, 200, { success: true });
  } catch (error) {
    console.error('Admin patient deletion failed:', error);
    const classified = classifyDatabaseError(error);
    return sendJson(res, classified.status, { error: classified.message, code: classified.code });
  }
}
