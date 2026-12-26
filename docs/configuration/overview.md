---
id: configuration
title: Configuration
description: How Aastro's declarative YAML configuration file is structured and organized
slug: /configuration
---

# Configuration Reference

Aastro uses a single declarative YAML configuration file.

:::info
Only YAML is supported. JSON and TOML are not supported to reduce complexity and avoid inconsistencies.
:::

## Minimal Configuration

Save this complete example as `aastro.yaml`. It defines one route, `GET /api/hello`, that forwards to
`http://127.0.0.1:8080/hello`. Replace the host and upstream path with the ones your service uses.

```yaml
version: 1
gateway:
  server:
    port: 7805
  admin:
    port: 7806
  routing:
    flows:
      - path: /api/hello
        method: GET
        upstreams:
          - name: hello
            hosts: http://127.0.0.1:8080
            path: /hello
```

Both listener ports are required and must differ. Define at least one flow under `gateway.routing.flows`
and at least one upstream for each flow. For fan-out to two or more upstreams, add `aggregation` to that
flow alongside `upstreams`. A flow with `streaming: true` must have exactly one upstream.

Check the file before starting Aastro:

```bash
aastro -t -c aastro.yaml
```

## Where Optional Settings Go

| Parent block | Settings to add there |
|---|---|
| Root | `debug` alongside `version` and `gateway` |
| `gateway` | `service` for the service name, and `observability` for `metrics` and `tracing` |
| `gateway.routing` | `trusted_proxies` and `rate_limiter` alongside `flows` |
| An item in `gateway.routing.flows` | `streaming`, `request_body`, `plugins`, and `middlewares` alongside `upstreams` |
| An item in a flow's `upstreams` | `policy`, `transport`, and `tls` alongside `name` and `hosts` |

The configuration is organized into focused sections, each covered on its own page:

| Section | Covers |
|---|---|
| [Server & Admin](configuration/server-admin) | The data port, TLS/mTLS, certificate hot-reload, the admin port, health & readiness probes |
| [Observability](configuration/observability) | Enabling metrics and tracing instrumentation |
| [Routing & Flows](configuration/routing-flows) | Trusted proxies, rate limiting, flow matching, aggregation, streaming |
| [Upstreams & Policy](configuration/upstreams) | Upstream targets, upstream TLS, retries, circuit breaker, load balancing |
| [Plugins & Middlewares](configuration/plugins-middlewares) | Registering plugins and middlewares on a flow |

## Root

Starting with Aastro 0.15.0, use `version: 1` in place of `schema: v1` in existing configurations.

```yaml
version: 1
debug: false
```

| Field    | Type   | Required | Default | Description                                                                                |
|----------|--------|----------|---------|--------------------------------------------------------------------------------------------|
| `version` | string | true     | -       | Configuration format version. Use `version: 1`. |
| `debug`  | bool   | false    | `false` | Enables debug logging. Adds verbose output across router, scatter, and upstream components |
| `gateway` | object | true    | -       | Contains the required `server`, `admin`, and `routing` blocks |
