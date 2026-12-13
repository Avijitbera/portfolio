import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";

export type AppDatabase = PostgresJsDatabase<typeof schema>;

declare global {
  var __portfolioSqlClient: ReturnType<typeof postgres> | undefined;
  var __portfolioDrizzleDb: AppDatabase | undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getDb(): AppDatabase {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not configured. Set DATABASE_URL in .env.local to connect to PostgreSQL.",
    );
  }

  if (globalThis.__portfolioDrizzleDb) {
    return globalThis.__portfolioDrizzleDb;
  }

  // `prepare: false` keeps compatibility with Supabase / Neon pooled connections.
  const client =
    globalThis.__portfolioSqlClient ??
    postgres(connectionString, {
      prepare: false,
      max: 10,
    });

  const db = drizzle(client, { schema });

  if (process.env.NODE_ENV !== "production") {
    globalThis.__portfolioSqlClient = client;
    globalThis.__portfolioDrizzleDb = db;
  }

  return db;
}

export function getSqlClient(): ReturnType<typeof postgres> {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (globalThis.__portfolioSqlClient) {
    return globalThis.__portfolioSqlClient;
  }

  const client = postgres(connectionString, {
    prepare: false,
    max: 10,
  });

  if (process.env.NODE_ENV !== "production") {
    globalThis.__portfolioSqlClient = client;
  }

  return client;
}
