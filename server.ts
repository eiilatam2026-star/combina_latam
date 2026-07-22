import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import healthHandler from './api/health.ts';
import readyHandler from './api/ready.ts';
import patientHandler from './api/patients.ts';
import dashboardHandler from './api/dashboard/stats.ts';
import loginHandler from './api/auth/login.ts';
import sessionHandler from './api/auth/session.ts';
import logoutHandler from './api/auth/logout.ts';
import adminPatientsHandler from './api/admin/patients.ts';
import adminPatientHandler from './api/admin/patients/[id].ts';

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);

  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.all('/api/health', healthHandler as any);
  app.all('/api/ready', readyHandler as any);
  app.all('/api/patients', patientHandler as any);
  app.all('/api/dashboard/stats', dashboardHandler as any);
  app.all('/api/auth/login', loginHandler as any);
  app.all('/api/auth/session', sessionHandler as any);
  app.all('/api/auth/logout', logoutHandler as any);
  app.all('/api/admin/patients', adminPatientsHandler as any);
  app.all('/api/admin/patients/:id', adminPatientHandler as any);

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`COMBINA-LATAM running at http://localhost:${port}`);
  });
}

startServer().catch((error) => {
  console.error('Unable to start server:', error);
  process.exit(1);
});
