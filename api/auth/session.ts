import type { ApiRequest, ApiResponse } from '../../src/server/http.ts';
import { sendJson, sendMethodNotAllowed } from '../../src/server/http.ts';
import { getAdminSession } from '../../src/server/admin-session.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') return sendMethodNotAllowed(res, ['GET']);
  try {
    const session = getAdminSession(req);
    if (!session) return sendJson(res, 200, { authenticated: false });
    return sendJson(res, 200, { authenticated: true, email: session.email, role: 'ADMIN' });
  } catch (error: any) {
    return sendJson(res, 200, {
      authenticated: false,
      configurationError: error?.message || 'La autenticación no está configurada.',
    });
  }
}
