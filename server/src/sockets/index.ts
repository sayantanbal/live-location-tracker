import type { Server as HttpServer } from "http";
import type { NextFunction, RequestHandler } from "express";
import { Server } from "socket.io";
import passport from "passport";
import { v4 as uuidv4 } from "uuid";
import { config } from "../config/env";
import { locationUpdateSchema } from "../validators/location";
import type { Producer } from "kafkajs";
import type { SessionUser } from "../auth/passport";
import { logger } from "../utils/logger";

const wrap =
  (middleware: RequestHandler) => (socket: any, next: (err?: any) => void) =>
    middleware(socket.request, {} as any, next as NextFunction);

export const createSocketServer = (
  server: HttpServer,
  sessionMiddleware: RequestHandler,
  producer: Producer,
) => {
  const io = new Server(server, {
    cors: {
      origin: config.clientOrigin,
      credentials: true,
    },
  });

  io.use(wrap(sessionMiddleware));
  io.use(wrap(passport.initialize()));
  io.use(wrap(passport.session()));
  io.use((socket, next) => {
    const user = socket.request.user as SessionUser | undefined;
    if (!user) {
      return next(new Error("unauthorized"));
    }
    socket.data.userId = user.id;
    socket.data.user = user;
    return next();
  });

  const lastUpdateByUser = new Map<string, number>();

  io.on("connection", (socket) => {
    const user = socket.data.user as SessionUser;
    logger.info("Socket connected", { userId: user.id });

    socket.on("location:update", async (payload, ack) => {
      const parsed = locationUpdateSchema.safeParse(payload);
      if (!parsed.success) {
        if (typeof ack === "function") {
          ack({ ok: false, error: "invalid_payload" });
        }
        return;
      }

      const lastSeen = lastUpdateByUser.get(user.id) || 0;
      if (Math.abs(parsed.data.timestamp - lastSeen) < 500) {
        if (typeof ack === "function") {
          ack({ ok: true, ignored: true });
        }
        return;
      }

      lastUpdateByUser.set(user.id, parsed.data.timestamp);

      const event = {
        eventId: uuidv4(),
        userId: user.id,
        source: "socket" as const,
        receivedAt: new Date().toISOString(),
        ...parsed.data,
      };

      try {
        await producer.send({
          topic: config.kafkaTopic,
          messages: [{ key: user.id, value: JSON.stringify(event) }],
        });

        if (typeof ack === "function") {
          ack({ ok: true });
        }
      } catch (error) {
        logger.error("Failed to publish location", { error });
        if (typeof ack === "function") {
          ack({ ok: false, error: "publish_failed" });
        }
      }
    });

    socket.on("disconnect", () => {
      logger.info("Socket disconnected", { userId: user.id });
      io.emit("user:offline", { userId: user.id, leftAt: Date.now() });
    });
  });

  return io;
};
