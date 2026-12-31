import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFound } from './middleware/errors.js';
import { authRoutes } from './routes/authRoutes.js';
import { incidentRoutes } from './routes/incidentRoutes.js';

// The app is built here and started in server.js, so tests can use it without opening a port.
export function createApp({ jwtSecret, clientOrigin }) {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: '20kb' }));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes(jwtSecret));
  app.use('/api/incidents', incidentRoutes(jwtSecret));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
