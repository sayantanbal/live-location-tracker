import { Kafka } from "kafkajs";
import { Server } from "socket.io";
import { z } from "zod";
import { config } from "../config/env";
import { logger } from "../utils/logger";
import { DedupeCache } from "../utils/dedupe";

const kafka = new Kafka({
  clientId: `${config.kafkaClientId}-broadcast`,
  brokers: config.kafkaBrokers,
  ssl: config.kafkaSsl || undefined,
  sasl: config.kafkaSasl,
});

const eventSchema = z.object({
  eventId: z.string().min(1),
  userId: z.string().min(1),
  latitude: z.number(),
  longitude: z.number(),
  accuracy: z.number().optional().nullable(),
  heading: z.number().optional().nullable(),
  speed: z.number().optional().nullable(),
  timestamp: z.number(),
  source: z.literal("socket"),
  receivedAt: z.string(),
});

export const startBroadcastConsumer = async (io: Server) => {
  const consumer = kafka.consumer({ groupId: "realtime-broadcast" });
  await consumer.connect();
  await consumer.subscribe({ topic: config.kafkaTopic, fromBeginning: false });

  const dedupe = new DedupeCache(60_000);

  await consumer.run({
    eachMessage: async ({ message }) => {
      if (!message.value) {
        return;
      }

      try {
        const payload = JSON.parse(message.value.toString());
        const parsed = eventSchema.parse(payload);
        if (dedupe.isDuplicate(parsed.eventId)) {
          return;
        }
        io.emit("location:broadcast", parsed);
      } catch (error) {
        logger.warn("Broadcast consumer ignored invalid event", { error });
      }
    },
  });

  logger.info("Broadcast consumer started");
  return consumer;
};
