import type { ApiRequest, ApiResponse } from '../../src/server/http.ts';
import { sendJson, sendMethodNotAllowed } from '../../src/server/http.ts';
import { clearSessionCookie } from '../../src/server/admin-session.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') return sendMethodNotAllowed(res, ['POST']);
  clearSessionCookie(req, res);
  return sendJson(res, 200, { success: true });
}
