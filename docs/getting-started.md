---
id: getting-started
title: Getting Started
description: Getting Started
slug: /getting-started
---

# Getting Started

## Requirements

- Go 1.22+ (for building from source)
- Docker (for container deployment)

## Install via Docker

```bash
docker pull capricont/aastro:latest

docker run \
  -p 7805:7805 \
  -v $(pwd)/config.yaml:/etc/aastro/config.yaml \
  -e AASTRO_CONFIG=/etc/aastro/config.yaml \
  capricont/aastro:latest
```

## Build from Source

```bash
git clone https://github.com/capricont/aastro.git
cd aastro

make all GOOS=linux GOARCH=amd64

./bin/aastro -c /path/to/config.yaml
```

## Minimal Configuration

```yaml
schema: v1

gateway:
  server:
    port: 7805
    timeout: 10s
  admin:
    port: 7806
  routing:
    flows:
      - path: /api/hello
        method: GET
        upstreams:
          - name: hello
            hosts: http://your-service.local
            path: /hello
            method: GET
            timeout: 3s
```

A flow with a single upstream (like this one) doesn't need `aggregation` - there's nothing to aggregate. The
upstream's response is proxied to the client as-is; see [Single-Upstream Flows](response-format#single-upstream-flows-proxy-mode).

Start the gateway:

```bash
aastro -c /path/to/config.yaml
```

Send a request:

```bash
curl http://localhost:7805/api/hello
```

## Health Check

Aastro exposes a built-in health endpoint. The `__` prefix avoids conflicts with user-defined flow paths.

```bash
curl http://localhost:7805/__health
# → 200 OK
```
