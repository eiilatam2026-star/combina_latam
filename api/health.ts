import type { ApiRequest, ApiResponse } from '../src/server/http.ts';
import { sendJson, sendMethodNotAllowed } from '../src/server/http.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') return sendMethodNotAllowed(res, ['GET']);
  return sendJson(res, 200, {
    status: 'ok',
    service: 'combina-latam-api',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
  });
}
