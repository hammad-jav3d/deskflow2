import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { config } from './config';
import { errorHandler, notFoundHandler } from './errors/AppError';
import authRoutes from './routes/auth';
import eventsRoutes from './routes/events';
import plansRoutes from './routes/plans';
import statsRoutes from './routes/stats';
import ticketsRoutes from './routes/tickets';
import usersRoutes from './routes/users';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: config.corsOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/v1/health', (_req, res) => {
    res.json({ data: { status: 'ok', service: 'deskflow-backend' } });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/plans', plansRoutes);
  app.use('/api/v1/tickets', ticketsRoutes);
  app.use('/api/v1/stats', statsRoutes);
  app.use('/api/v1/users', usersRoutes);
  app.use('/api/v1/events', eventsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
