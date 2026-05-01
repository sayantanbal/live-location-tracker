#!/usr/bin/env bash
set -euo pipefail

TOPIC_NAME=${1:-location-updates}

if ! docker ps --format '{{.Names}}' | grep -q '^redpanda$'; then
  echo "Redpanda container not running. Start it with: docker compose -f docker/docker-compose.yml up -d"
  exit 1
fi

docker exec -it redpanda rpk topic create "$TOPIC_NAME" --partitions 3 --replicas 1 || true
