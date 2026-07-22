import type { ApiRequest, ApiResponse } from '../src/server/http.ts';
import { sendJson, sendMethodNotAllowed } from '../src/server/http.ts';
import { classifyDatabaseError, getDatabaseStatus } from '../src/server/database.ts';
import { getAdminEmail, getAdminPassword, getAppSecret, hasDatabaseConfiguration } from '../src/server/config.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') return sendMethodNotAllowed(res, ['GET']);

  const configuration = {
    databaseUrl: hasDatabaseConfiguration(),
    adminEmail: Boolean(getAdminEmail()),
    adminPassword: true,
    appSecret: true,
  };

  try {
    getAdminPassword();
  } catch {
    configuration.adminPassword = false;
  }
  try {
    getAppSecret();
  } catch {
    configuration.appSecret = false;
  }

  try {
    const database = await getDatabaseStatus();
    return sendJson(res, 200, { status: 'ready', configuration, database });
  } catch (error) {
    const classified = classifyDatabaseError(error);
    return sendJson(res, classified.status, {
      status: 'unavailable',
      code: classified.code,
      error: classified.message,
      configuration,
    });
  }
}
