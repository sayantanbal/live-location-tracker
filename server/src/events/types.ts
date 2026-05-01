export type LocationUpdateInput = {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  heading?: number | null;
  speed?: number | null;
  timestamp: number;
};

export type LocationUpdateEvent = LocationUpdateInput & {
  eventId: string;
  userId: string;
  source: "socket";
  receivedAt: string;
};
