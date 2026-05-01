import path from "path";
import dotenv from "dotenv";
import type { SASLOptions } from "kafkajs";

const repoRoot = path.resolve(process.cwd(), "..");
const envPath = process.env.ENV_PATH || path.join(repoRoot, ".env");

dotenv.config({ path: envPath });

type RequiredEnv = {
  port: number;
  serverBaseUrl: string;
  clientOrigin: string;
  sessionSecret: string;
  kafkaBrokers: string[];
  kafkaClientId: string;
  kafkaTopic: string;
  kafkaSsl: boolean;
  kafkaSasl?: SASLOptions;
  googleClientId?: string;
  googleClientSecret?: string;
  googleSecretPath?: string;
  repositoryRoot: string;
};

const readNumber = (value: string | undefined, fallback: number) => {
  const parsed = value ? Number(value) : NaN;
  return Number.isFinite(parsed) ? parsed : fallback;
};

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

export const config: RequiredEnv = {
  port: readNumber(process.env.PORT, 3000),
  serverBaseUrl: process.env.SERVER_BASE_URL || "http://localhost:3000",
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  sessionSecret: process.env.SESSION_SECRET || "dev-session-secret",
  kafkaBrokers: (process.env.KAFKA_BROKERS || "localhost:9092")
    .split(",")
    .map((broker) => broker.trim())
    .filter(Boolean),
  kafkaClientId: process.env.KAFKA_CLIENT_ID || "live-location-server",
  kafkaTopic: process.env.KAFKA_TOPIC || "location-updates",
  kafkaSsl:
    process.env.KAFKA_SSL === "true" ||
    Boolean(process.env.KAFKA_SASL_MECHANISM),
  kafkaSasl: buildKafkaSasl(
    process.env.KAFKA_SASL_MECHANISM,
    process.env.KAFKA_SASL_USERNAME,
    process.env.KAFKA_SASL_PASSWORD,
  ),
  googleClientId: process.env.GOOGLE_CLIENT_ID,
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET,
  googleSecretPath: process.env.GOOGLE_CLIENT_SECRET_PATH,
  repositoryRoot: repoRoot,
};
