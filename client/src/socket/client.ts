import { io, Socket } from "socket.io-client";

export const createSocket = (): Socket => {
  const socketUrl =
    import.meta.env.VITE_SOCKET_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:3000";

  return io(socketUrl, {
    transports: ["websocket"],
    withCredentials: true,
  });
};
