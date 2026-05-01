import { Kafka } from "kafkajs";
import { kafkaConfig } from "../shared/kafka";
import { locationEventSchema, LocationEvent } from "../shared/events";
import { ensureSchema, pool } from "./db";

const kafka = new Kafka({
  clientId: `${kafkaConfig.clientId}-persistence`,
  brokers: kafkaConfig.brokers,
  ssl: kafkaConfig.ssl || undefined,
  sasl: kafkaConfig.sasl,
});

const buildInsert = (events: LocationEvent[]) => {
  const columns = [
    "event_id",
    "user_id",
    "latitude",
    "longitude",
    "accuracy",
    "heading",
    "speed",
    "occurred_at",
    "received_at",
  ];

  const values: Array<string | number | null | Date> = [];
  const placeholders = events
    .map((event, index) => {
      const offset = index * columns.length;
      values.push(
        event.eventId,
        event.userId,
        event.latitude,
        event.longitude,
        event.accuracy ?? null,
        event.heading ?? null,
        event.speed ?? null,
        new Date(event.timestamp),
        new Date(event.receivedAt),
      );

      const tokens = columns.map((_, colIndex) => `$${offset + colIndex + 1}`);
      return `(${tokens.join(", ")})`;
    })
    .join(", ");

  return {
    text: `INSERT INTO location_history (${columns.join(", ")}) VALUES ${placeholders} ON CONFLICT (event_id) DO NOTHING`,
    values,
  };
};

export const startPersistenceConsumer = async () => {
  await ensureSchema();

  const consumer = kafka.consumer({ groupId: "location-persist" });
  await consumer.connect();
  await consumer.subscribe({ topic: kafkaConfig.topic, fromBeginning: false });

  let batch: LocationEvent[] = [];
  const maxBatch = 25;

  const flush = async () => {
    if (!batch.length) {
      return;
    }

    const currentBatch = batch;
    batch = [];

    const query = buildInsert(currentBatch);
    await pool.query(query.text, query.values);
  };

  const interval = setInterval(() => {
    void flush().catch(() => undefined);
  }, 2000);

  await consumer.run({
    eachMessage: async ({ message }) => {
      if (!message.value) {
        return;
      }

      try {
        const parsed = locationEventSchema.parse(
          JSON.parse(message.value.toString()),
        );
        batch.push(parsed);

        if (batch.length >= maxBatch) {
          await flush();
        }
      } catch {
        return;
      }
    },
  });

  const shutdown = async () => {
    clearInterval(interval);
    await flush();
    await consumer.disconnect();
    await pool.end();
  };

  process.on("SIGINT", () => {
    void shutdown();
  });

  process.on("SIGTERM", () => {
    void shutdown();
  });
};
