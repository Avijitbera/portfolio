import { getSqlClient } from "@/db";

try {
  process.loadEnvFile(".env.local");
} catch {
  try {
    process.loadEnvFile(".env");
  } catch {
    // Environment variables may already be injected by the shell.
  }
}

async function initVector() {
  const sql = getSqlClient();
  await sql`CREATE EXTENSION IF NOT EXISTS vector`;
  await sql.end();
  console.log("pgvector extension verified/enabled.");
}

initVector().catch((error) => {
  console.error("Failed to initialize pgvector extension:", error);
  process.exit(1);
});
