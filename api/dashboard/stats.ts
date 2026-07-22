import type { ApiRequest, ApiResponse } from '../../src/server/http.ts';
import { sendJson, sendMethodNotAllowed } from '../../src/server/http.ts';
import { classifyDatabaseError, getDashboardStats } from '../../src/server/database.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') return sendMethodNotAllowed(res, ['GET']);
  try {
    const stats = await getDashboardStats();
    return sendJson(res, 200, stats);
  } catch (error) {
    console.error('Dashboard stats failed:', error);
    const classified = classifyDatabaseError(error);
    return sendJson(res, classified.status, { error: classified.message, code: classified.code });
  }
}
