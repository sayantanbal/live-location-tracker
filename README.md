# Live Location Tracker

Real-time location tracking system with Google OIDC, Socket.IO, Kafka (Redpanda Cloud), and Postgres (Neon).

## Project Overview
- Authenticated users share live location via Socket.IO.
- Server publishes location events to Kafka.
- Kafka consumer group broadcasts updates to all sockets.
- Separate consumer group persists location history to Postgres in batches.

## Tech Stack
- **Frontend:** Vite + TypeScript + Leaflet
- **Backend:** Node.js + Express + Socket.IO + Passport OIDC
- **Streaming:** Kafka (Redpanda Cloud)
- **Database:** Postgres (Neon)

## Folder Structure
- **client/**: Frontend app
- **server/**: Express + Socket.IO + Kafka producer + broadcast consumer
- **consumers/**: Kafka persistence consumer
- **database/**: Schema SQL
- **docker/**: Redpanda Docker Compose (optional)
- **docs/**: Architecture and event flow notes

## Setup Steps
1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Copy environment file:
   ```bash
   cp .env.example .env
   ```
3. Configure Kafka:
   - **Hosted Redpanda:** set `KAFKA_BROKERS`, `KAFKA_SSL=true`, and SASL vars in `.env`.
   - **Local Redpanda (optional):**
     ```bash
     docker compose -f docker/docker-compose.yml up -d
     ./scripts/create-topics.sh
     ```
4. Run database schema on Neon:
   ```sql
   -- Execute database/schema.sql in Neon
   ```
5. Start services:
   ```bash
   pnpm dev
   ```

## Environment Variables
See [.env.example](.env.example).

Required:
- `DATABASE_URL`
- `SESSION_SECRET`
- Google OIDC credentials (see below)
- Kafka credentials for hosted Redpanda (if not using local docker)

## OIDC Auth Setup (Google)
- Use the provided client secret JSON file in the repo.
- Ensure Google console has this redirect URL:
  - `http://localhost:3000/api/auth/callback/google`
- `.env` can either specify `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, or use:
  - `GOOGLE_CLIENT_SECRET_PATH=./client_secret_...json`

## Socket Event Flow
- `location:update` (client → server)
- `location:broadcast` (server → all clients)
- `user:offline` (server → all clients)

## Kafka Event Flow
- Server publishes to `location-updates`
- **Consumer group `realtime-broadcast`** reads and emits to sockets
- **Consumer group `location-persist`** writes to Postgres

## Why Kafka Here
- Socket event spikes can overwhelm DB writes if every update is stored immediately.
- Kafka buffers bursts and allows multiple consumers to handle different workloads.
- Consumer groups let multiple services handle the same event stream independently.

## Demo Video
- YouTube link: **TODO**

## Live Deployment
- Link: **TODO**

## Repository
- https://github.com/sayantanbal/live-location-tracker

## Assumptions & Limitations
- Session store uses in-memory storage for demo purposes.
- TLS and production hardening are out of scope.
- Stale users are removed client-side after a TTL.

## Scripts
- `pnpm dev`: run server, client, and consumers
- `pnpm build`: build all packages
- `./scripts/create-topics.sh`: create Kafka topic

## Demo Checklist
- Login flow works
- Two browser windows show live movement
- Location permissions granted
- Map markers update in real-time

## Submission Checklist
- Public GitHub repository link
- YouTube unlisted demo video link
- Live deployed link (if possible)
- README includes setup steps, env vars, and flow explanations
