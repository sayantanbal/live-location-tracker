# Architecture

- Client authenticates with Google OIDC.
- Socket.IO uses the server session to bind a user identity to the socket.
- Location updates go to Kafka, not directly to the database.
- Kafka consumers process events:
  - Broadcast consumer emits to connected sockets.
  - Persistence consumer writes to Postgres in batches.
