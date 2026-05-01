import { z } from "zod";

export const locationEventSchema = z.object({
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

export type LocationEvent = z.infer<typeof locationEventSchema>;
