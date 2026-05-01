# Event Flow

1. User logs in with Google OIDC.
2. Client obtains geolocation permission.
3. Client emits `location:update` over Socket.IO.
4. Server validates and publishes to Kafka `location-updates`.
5. Broadcast consumer reads and emits `location:broadcast`.
6. Persistence consumer writes to Postgres.
