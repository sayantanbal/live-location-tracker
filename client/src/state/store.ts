export type GeoPayload = {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  heading?: number | null;
  speed?: number | null;
  timestamp: number;
};

export type LocationState = {
  latest: GeoPayload | null;
};

export const createLocationState = (): LocationState => ({
  latest: null,
});
