import "leaflet/dist/leaflet.css";
import "./styles.css";
import { createSocket } from "./socket/client";
import { createMapController, BroadcastEvent } from "./map/map";
import { createLocationState } from "./state/store";
import { getSession, loginUrl, logout } from "./auth/session";

const statusText = document.getElementById("status-text") as HTMLDivElement;
const locationStatus = document.getElementById(
  "location-status",
) as HTMLDivElement;
const loginBtn = document.getElementById("login-btn") as HTMLButtonElement;
const logoutBtn = document.getElementById("logout-btn") as HTMLButtonElement;
const userInfo = document.getElementById("user-info") as HTMLDivElement;

const mapController = createMapController("map");
const locationState = createLocationState();

const locationIntervalMs = Number(
  import.meta.env.VITE_LOCATION_INTERVAL_MS || 2000,
);
const staleTtlMs = Number(import.meta.env.VITE_STALE_USER_TTL_MS || 15000);

let socket: ReturnType<typeof createSocket> | null = null;
let currentUserId: string | null = null;

const setStatus = (text: string) => {
  statusText.textContent = text;
};

const setLocationStatus = (text: string) => {
  locationStatus.textContent = text;
};

const setAuthButtons = (authenticated: boolean) => {
  loginBtn.style.display = authenticated ? "none" : "inline-flex";
  logoutBtn.style.display = authenticated ? "inline-flex" : "none";
};

const startLocationUpdates = () => {
  if (!navigator.geolocation) {
    setLocationStatus("Geolocation is not supported in this browser.");
    return;
  }

  navigator.geolocation.watchPosition(
    (position) => {
      locationState.latest = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        heading: position.coords.heading,
        speed: position.coords.speed,
        timestamp: position.timestamp,
      };
      setLocationStatus("Location is active.");

      if (currentUserId && locationState.latest) {
        const evt: BroadcastEvent = {
          eventId: `${currentUserId}-${locationState.latest.timestamp}`,
          userId: currentUserId,
          latitude: locationState.latest.latitude,
          longitude: locationState.latest.longitude,
          accuracy: locationState.latest.accuracy ?? null,
          heading: locationState.latest.heading ?? null,
          speed: locationState.latest.speed ?? null,
          timestamp: locationState.latest.timestamp,
          source: "socket",
          receivedAt: new Date().toISOString(),
        };
        mapController.updateUser(evt);
      }
    },
    (error) => {
      setLocationStatus(`Location error: ${error.message}`);
    },
    {
      enableHighAccuracy: true,
      maximumAge: 1000,
      timeout: 10000,
    },
  );

  setInterval(() => {
    if (!locationState.latest) {
      return;
    }

    socket?.emit(
      "location:update",
      locationState.latest,
      (ack: { ok: boolean; ignored?: boolean }) => {
        if (ack?.ignored) {
          return;
        }
      },
    );
  }, locationIntervalMs);
};

const wireSocketHandlers = () => {
  if (!socket) {
    return;
  }

  socket.on("connect", () => {
    setStatus("Socket connected.");
  });

  socket.on("connect_error", () => {
    setStatus("Socket connection failed. Are you logged in?");
  });

  socket.on("location:broadcast", (event: BroadcastEvent) => {
    mapController.updateUser(event);
  });

  socket.on("user:offline", (event: { userId: string }) => {
    mapController.removeUser(event.userId);
  });
};

const init = async () => {
  setAuthButtons(false);
  loginBtn.onclick = () => {
    window.location.href = loginUrl;
  };

  logoutBtn.onclick = async () => {
    await logout();
    window.location.reload();
  };

  const session = await getSession();
  if (!session.authenticated) {
    setStatus("Login required to share location.");
    userInfo.textContent = "";
    setAuthButtons(false);
    return;
  }

  setAuthButtons(true);
  socket = createSocket();
  wireSocketHandlers();
  currentUserId = session.user.id;
  mapController.setCurrentUser(session.user.id);
  userInfo.textContent = `Signed in as ${session.user.displayName}`;
  setStatus("Authenticated. Waiting for location...");
  startLocationUpdates();
};

setInterval(() => {
  mapController.removeStale(staleTtlMs);
}, 5000);

void init();
