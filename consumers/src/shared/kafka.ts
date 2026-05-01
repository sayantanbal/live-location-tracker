import path from "path";
import dotenv from "dotenv";
import type { SASLOptions } from "kafkajs";

const repoRoot = path.resolve(process.cwd(), "..");
const envPath = process.env.ENV_PATH || path.join(repoRoot, ".env");

dotenv.config({ path: envPath });

const buildKafkaSasl = (
  mechanism: string | undefined,
  username: string | undefined,
  password: string | undefined,
): SASLOptions | undefined => {
  if (!mechanism || !username || !password) {
    return undefined;
  }

  switch (mechanism.toLowerCase()) {
    case "plain":
      return { mechanism: "plain", username, password };
    case "scram-sha-256":
      return { mechanism: "scram-sha-256", username, password };
    case "scram-sha-512":
      return { mechanism: "scram-sha-512", username, password };
    default:
      return undefined;
  }
};

export const kafkaConfig = {
  brokers: (process.env.KAFKA_BROKERS || "localhost:9092")
    .split(",")
    .map((broker) => broker.trim())
    .filter(Boolean),
  clientId: process.env.KAFKA_CLIENT_ID || "live-location-consumers",
  topic: process.env.KAFKA_TOPIC || "location-updates",
  ssl:
    process.env.KAFKA_SSL === "true" ||
    Boolean(process.env.KAFKA_SASL_MECHANISM),
  sasl: buildKafkaSasl(
    process.env.KAFKA_SASL_MECHANISM,
    process.env.KAFKA_SASL_USERNAME,
    process.env.KAFKA_SASL_PASSWORD,
  ),
};

export const databaseUrl = process.env.DATABASE_URL || "";
