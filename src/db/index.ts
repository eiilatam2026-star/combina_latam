import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.ts';

type AppDatabase = NodePgDatabase<typeof schema>;

declare global {
  // eslint-disable-next-line no-var
  var __combinaPostgresPool: pg.Pool | undefined;
  // eslint-disable-next-line no-var
  var __combinaDatabase: AppDatabase | undefined;
}

function buildPoolConfig(): pg.PoolConfig {
  const connectionString = (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.NEON_DATABASE_URL
  )?.trim();
  const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const sslDisabled = process.env.DATABASE_SSL === 'false';
  const ssl = sslDisabled ? false : isProduction ? { rejectUnauthorized: false } : undefined;

  if (connectionString) {
    return {
      connectionString,
      ssl,
      max: Number(process.env.DATABASE_POOL_MAX || (isProduction ? 3 : 10)),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
    };
  }

  const { SQL_HOST, SQL_USER, SQL_PASSWORD, SQL_DB_NAME } = process.env;
  if (!SQL_HOST || !SQL_USER || !SQL_PASSWORD || !SQL_DB_NAME) {
    throw new Error(
      'Database configuration missing. Set DATABASE_URL, POSTGRES_URL or SQL_HOST, SQL_USER, SQL_PASSWORD and SQL_DB_NAME.',
    );
  }

  return {
    host: SQL_HOST,
    port: Number(process.env.SQL_PORT || 5432),
    user: SQL_USER,
    password: SQL_PASSWORD,
    database: SQL_DB_NAME,
    ssl,
    max: Number(process.env.DATABASE_POOL_MAX || (isProduction ? 3 : 10)),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 15_000,
  };
}

export function getPool(): pg.Pool {
  if (!globalThis.__combinaPostgresPool) {
    const pool = new pg.Pool(buildPoolConfig());
    pool.on('error', (error) => {
      console.error('Unexpected PostgreSQL pool error:', error);
    });
    globalThis.__combinaPostgresPool = pool;
  }

  return globalThis.__combinaPostgresPool;
}

export function getDb(): AppDatabase {
  if (!globalThis.__combinaDatabase) {
    globalThis.__combinaDatabase = drizzle(getPool(), { schema });
  }

  return globalThis.__combinaDatabase;
}
