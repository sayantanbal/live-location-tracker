import { Kafka, Admin } from "kafkajs";
import { config } from "../config/env";

const kafka = new Kafka({
  clientId: `${config.kafkaClientId}-admin`,
  brokers: config.kafkaBrokers,
  ssl: config.kafkaSsl || undefined,
  sasl: config.kafkaSasl,
});

export const createAdmin = async (): Promise<Admin> => {
  const admin = kafka.admin();
  await admin.connect();
  return admin;
};
