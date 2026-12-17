import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  databasePath: path.resolve(
    process.cwd(),
    process.env.DATABASE_PATH || './data/deskflow.db'
  ),
  jwtAccessSecret:
    process.env.JWT_ACCESS_SECRET || 'deskflow-dev-access-secret-key-min-32-chars',
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET || 'deskflow-dev-refresh-secret-key-min-32-chars',
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
};
