import { Kafka, Producer } from "kafkajs";
import { config } from "../config/env";

const kafka = new Kafka({
  clientId: config.kafkaClientId,
  brokers: config.kafkaBrokers,
  ssl: config.kafkaSsl || undefined,
  sasl: config.kafkaSasl,
});

export const createProducer = async (): Promise<Producer> => {
  const producer = kafka.producer();
  await producer.connect();
  return producer;
};
