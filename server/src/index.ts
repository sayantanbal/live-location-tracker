import http from "http";
import express from "express";
import cors from "cors";
import session from "express-session";
import cookieParser from "cookie-parser";
import passport from "passport";
import { config } from "./config/env";
import { configurePassport } from "./auth/passport";
import routes from "./http/routes";
import { createAdmin } from "./kafka/admin";
import { createProducer } from "./kafka/producer";
import { startBroadcastConsumer } from "./kafka/consumer";
import { createSocketServer } from "./sockets";
import { logger } from "./utils/logger";

const app = express();

app.use(
  cors({
    origin: config.clientOrigin,
    credentials: true,
  }),
);
app.use(express.json({ limit: "200kb" }));
app.use(cookieParser());

configurePassport();

const sessionMiddleware = session({
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
  },
});

app.use(sessionMiddleware);
app.use(passport.initialize());
app.use(passport.session());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api", routes);

const server = http.createServer(app);

const start = async () => {
  let admin: Awaited<ReturnType<typeof createAdmin>> | null = null;
  let producer: Awaited<ReturnType<typeof createProducer>> | null = null;

  try {
    admin = await createAdmin();
  } catch (error) {
    logger.warn("Failed to connect to Kafka for admin operations", { error });
  }

  app.get("/api/kafka/health", async (_req, res) => {
    if (!admin) {
      return res
        .status(500)
        .json({ ok: false, error: "admin_not_initialized" });
    }
    try {
      const topics = await admin.listTopics();
      res.json({ ok: true, topics: topics.length });
    } catch (error) {
      logger.error("Kafka health check failed", { error });
      res.status(500).json({ ok: false, error: "kafka_unreachable" });
    }
  });

  try {
    producer = await createProducer();
  } catch (error) {
    logger.error("Failed to create Kafka producer", { error });
    return process.exit(1);
  }

  const io = createSocketServer(server, sessionMiddleware, producer);

  startBroadcastConsumer(io).catch((error) => {
    logger.warn(
      "Broadcast consumer failed to start. Socket location updates will not be broadcast.",
      { error },
    );
  });

  server.listen(config.port, () => {
    logger.info(`Server running on ${config.serverBaseUrl}`);
  });
};

start().catch((error) => {
  logger.error("Failed to start server", { error });
  process.exit(1);
});
