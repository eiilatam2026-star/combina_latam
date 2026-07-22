import type { ApiRequest, ApiResponse } from '../../src/server/http.ts';
import { getClientIp, readJsonBody, sendJson, sendMethodNotAllowed } from '../../src/server/http.ts';
import { createSessionToken, setSessionCookie, verifyAdminCredentials } from '../../src/server/admin-session.ts';
import { ConfigurationError, getAdminEmail } from '../../src/server/config.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') return sendMethodNotAllowed(res, ['POST']);

  try {
    const body = await readJsonBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !password) {
      return sendJson(res, 400, { error: 'Ingrese el correo y la contraseña.', code: 'MISSING_CREDENTIALS' });
    }

    if (!verifyAdminCredentials(email, password)) {
      console.warn('Rejected admin login attempt', { ip: getClientIp(req), email });
      await new Promise((resolve) => setTimeout(resolve, 350));
      return sendJson(res, 401, { error: 'Correo o contraseña incorrectos.', code: 'INVALID_CREDENTIALS' });
    }

    const adminEmail = getAdminEmail();
    setSessionCookie(req, res, createSessionToken(adminEmail));
    return sendJson(res, 200, { authenticated: true, email: adminEmail, role: 'ADMIN' });
  } catch (error) {
    console.error('Admin login failed:', error);
    if (error instanceof ConfigurationError) {
      return sendJson(res, 503, { error: error.message, code: error.code });
    }
    return sendJson(res, 500, { error: 'No fue posible iniciar sesión.', code: 'LOGIN_ERROR' });
  }
}
