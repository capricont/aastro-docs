---
id: getting-started
title: Getting Started
description: Getting Started
slug: /getting-started
---

# Getting Started

## Requirements

- Go 1.26.12 and a C toolchain to build the current source checkout. When building plugins for an existing binary,
  use the exact Go version reported by `aastro -V`.
- Docker (for container deployment)

## Install via Docker

For a runnable demo with two stub upstreams, see the [Docker Compose fan-out example](https://github.com/capricont/aastro#try-fan-out-with-docker-compose).

To run the gateway with your own upstream, save the minimal configuration below as `config.yaml` and replace `http://your-service.local` with a host reachable from the container. For Docker, uncomment `bind_addr: 0.0.0.0` under `gateway.admin` in the config below so Docker can forward the admin port to host loopback.

```bash
docker pull capricont/aastro:0.12.0

docker run \
  -p 7805:7805 \
  -p 127.0.0.1:7806:7806 \
  -v "$(pwd)/config.yaml:/etc/aastro/config.yaml:ro" \
  capricont/aastro:0.12.0
```

## Build from Source

```bash
git clone https://github.com/capricont/aastro.git
cd aastro

make all GOOS="$(go env GOOS)" GOARCH="$(go env GOARCH)"

./.bin/aastro -c /path/to/config.yaml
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
    # bind_addr: 0.0.0.0  # Uncomment for the Docker command above.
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

Aastro serves `/__health` on the admin listener, which binds to `127.0.0.1` by default. The configuration above uses admin port `7806`. The Docker command publishes that port on host loopback.

```bash
curl -i http://127.0.0.1:7806/__health
# → 200 OK
```
