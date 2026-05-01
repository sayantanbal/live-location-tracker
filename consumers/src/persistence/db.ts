import { Pool } from "pg";
import { databaseUrl } from "../shared/kafka";

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required for persistence consumer");
}

export const pool = new Pool({
  connectionString: databaseUrl,
  max: 5,
});

const schemaSql = `
CREATE TABLE IF NOT EXISTS location_history (
  id BIGSERIAL PRIMARY KEY,
  event_id TEXT UNIQUE NOT NULL,
  user_id TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  accuracy DOUBLE PRECISION,
  heading DOUBLE PRECISION,
  speed DOUBLE PRECISION,
  occurred_at TIMESTAMPTZ NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_location_history_user_time
  ON location_history (user_id, occurred_at DESC);
`;

export const ensureSchema = async () => {
  await pool.query(schemaSql);
};
