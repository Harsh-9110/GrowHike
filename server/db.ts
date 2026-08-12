import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "../shared/schema";

// Configure Neon for optimal performance
neonConfig.webSocketConstructor = ws;
neonConfig.poolQueryViaFetch = true;

export const isDatabaseConfigured = !!process.env.DATABASE_URL;

if (!isDatabaseConfigured) {
  console.warn("⚠️ DATABASE_URL not set. Running GROW HIKE in high-performance In-Memory Mode with Demo & Live API support.");
}

// Enhanced connection pool configuration for Neon
export const pool = isDatabaseConfigured
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    })
  : null;

export const db = pool ? drizzle({ client: pool, schema }) : (null as any);

// Health check function for database
export async function checkDatabaseHealth() {
  if (!isDatabaseConfigured || !db) {
    return { healthy: true, mode: 'in-memory', message: 'In-Memory fallback storage operational' };
  }
  try {
    const result = await db.execute('SELECT 1 as health');
    return { healthy: true, result };
  } catch (error) {
    console.error('Database health check failed:', error);
    return { healthy: false, error: (error as Error).message };
  }
}

// Connection info
export function getDatabaseInfo() {
  if (!isDatabaseConfigured || !process.env.DATABASE_URL) {
    return {
      host: 'in-memory-demo',
      database: 'growhike_mem',
      port: '5432',
      ssl: 'off',
      mode: 'in-memory'
    };
  }
  try {
    const url = new URL(process.env.DATABASE_URL);
    return {
      host: url.hostname,
      database: url.pathname.slice(1),
      port: url.port || '5432',
      ssl: url.searchParams.get('sslmode') || 'require'
    };
  } catch (e) {
    return {
      host: 'localhost',
      database: 'growhike',
      port: '5432',
      ssl: 'off'
    };
  }
}