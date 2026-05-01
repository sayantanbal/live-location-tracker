import L from "leaflet";

export type BroadcastEvent = {
  eventId: string;
  userId: string;
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  heading?: number | null;
  speed?: number | null;
  timestamp: number;
  source: "socket";
  receivedAt: string;
};

const createMarkerIcon = (variant: "current" | "other") => {
  return L.divIcon({
    className: "",
    html: `<div class=\"user-marker ${variant}\"></div>`,
  });
};

export class MapController {
  private map: L.Map;
  private markers = new Map<string, L.Marker>();
  private lastSeen = new Map<string, number>();
  private currentUserId: string | null = null;

  constructor(map: L.Map) {
    this.map = map;
  }

  setCurrentUser(userId: string) {
    this.currentUserId = userId;
  }

  updateUser(event: BroadcastEvent) {
    const isCurrent = event.userId === this.currentUserId;
    const icon = createMarkerIcon(isCurrent ? "current" : "other");
    const position: L.LatLngExpression = [event.latitude, event.longitude];

    const marker = this.markers.get(event.userId);
    if (marker) {
      marker.setLatLng(position);
      marker.setIcon(icon);
    } else {
      const nextMarker = L.marker(position, { icon });
      nextMarker.addTo(this.map);
      this.markers.set(event.userId, nextMarker);
    }

    if (isCurrent) {
      this.map.setView(position, this.map.getZoom(), { animate: true });
    }

    this.lastSeen.set(event.userId, Date.now());
  }

  removeUser(userId: string) {
    const marker = this.markers.get(userId);
    if (marker) {
      this.map.removeLayer(marker);
      this.markers.delete(userId);
      this.lastSeen.delete(userId);
    }
  }

  removeStale(ttlMs: number) {
    const now = Date.now();
    for (const [userId, lastSeen] of this.lastSeen.entries()) {
      if (now - lastSeen > ttlMs) {
        this.removeUser(userId);
      }
    }
  }
}

export const createMapController = (elementId: string) => {
  const map = L.map(elementId, {
    zoomControl: true,
  }).setView([22.5726, 88.3639], 12);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
  }).addTo(map);

  return new MapController(map);
};
