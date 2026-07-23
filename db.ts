import dotenv from "dotenv";
import { Pool, type PoolConfig } from "pg";

dotenv.config();

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is required");
}

function getSslConfig(connectionString: string): PoolConfig["ssl"] {
  if (connectionString.includes("sslmode=disable")) {
    return false;
  }
  if (
    connectionString.includes("sslmode=require") ||
    connectionString.includes("railway.app")
  ) {
    return { rejectUnauthorized: false };
  }

  try {
    const host = new URL(connectionString).hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return false;
    }
  } catch {
    // Fall through to production default below.
  }

  return process.env.NODE_ENV === "production"
    ? { rejectUnauthorized: false }
    : false;
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: getSslConfig(process.env.DATABASE_URL),
});

pool.on("connect", () => {
  console.log("Connected to PostgreSQL");
});

pool.on("error", (err) => {
  console.error("PostgreSQL pool error:", err);
  process.exit(1);
});

export async function initDb(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS resources (
      id TEXT PRIMARY KEY,
      type TEXT,
      name TEXT,
      latitude DOUBLE PRECISION,
      longitude DOUBLE PRECISION,
      availability TEXT,
      "lastUpdated" TEXT
    );

    CREATE TABLE IF NOT EXISTS distributions (
      id TEXT PRIMARY KEY,
      "providerName" TEXT,
      message TEXT,
      latitude DOUBLE PRECISION,
      longitude DOUBLE PRECISION,
      timestamp BIGINT
    );

    CREATE TABLE IF NOT EXISTS sos_events (
      id TEXT PRIMARY KEY,
      "deviceId" TEXT,
      username TEXT,
      type TEXT,
      message TEXT,
      latitude DOUBLE PRECISION,
      longitude DOUBLE PRECISION,
      timestamp BIGINT
    );

    CREATE TABLE IF NOT EXISTS active_users (
      "deviceId" TEXT PRIMARY KEY,
      timestamp BIGINT
    );

    CREATE TABLE IF NOT EXISTS globe_messages (
      id TEXT PRIMARY KEY,
      username TEXT,
      message TEXT,
      latitude DOUBLE PRECISION,
      longitude DOUBLE PRECISION,
      reactions TEXT,
      timestamp BIGINT
    );
  `);

  try {
    await pool.query(`ALTER TABLE sos_events ADD COLUMN IF NOT EXISTS message TEXT`);
  } catch {
    // Column already exists on older PostgreSQL versions without IF NOT EXISTS support
  }

  const { rows } = await pool.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM resources"
  );
  if (rows[0]?.count === "0") {
    await pool.query(
      `INSERT INTO resources (id, type, name, latitude, longitude, availability, "lastUpdated")
       VALUES ($1, $2, $3, $4, $5, $6, $7), ($8, $9, $10, $11, $12, $13, $14)`,
      [
        "1",
        "medical",
        "City Hospital",
        37.425,
        -122.085,
        "High",
        "10 mins ago",
        "2",
        "medical",
        "First Aid Post",
        37.418,
        -122.079,
        "Medium",
        "2 mins ago",
      ]
    );
  }
}
