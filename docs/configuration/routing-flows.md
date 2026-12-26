---
id: configuration-routing-flows
title: Routing & Flows
description: Trusted proxies, rate limiting, flow matching, aggregation, and streaming
slug: /configuration/routing-flows
---

# Routing & Flows

## Routing

```yaml
gateway:
  routing:
    trusted_proxies:
      - 127.0.0.1/32
      - 10.0.0.0/8
    rate_limiter:
      enabled: true
      config:
        limit: 100
        window: 1s
    flows:
      - path: /api/health
        method: GET
        upstreams:
          - name: health
            hosts: http://health-service.local
```

| Field                  | Type       | Default | Description                                         |
|------------------------|------------|---------|-----------------------------------------------------|
| `trusted_proxies`      | list[CIDR] | `[]`    | IP ranges of trusted proxies |
| `rate_limiter.enabled` | bool       | `false` | Enable per-IP rate limiting                         |
| `rate_limiter.config`  | map        | -       | Rate limiter configuration (`limit`, `window`)      |

**Trusted proxies.** Aastro checks the immediate peer against `trusted_proxies`. If it is outside those ranges,
Aastro uses the socket peer address. Leave the list empty if clients connect directly to Aastro.

For a trusted peer, Aastro resolves the client IP in this order.

1. `Forwarded` ([RFC 7239](https://www.rfc-editor.org/rfc/rfc7239.html#section-5.2)). Aastro walks the `for=` entries
   from right to left across all field lines and takes the first IP outside the trusted ranges. An unusable hop such
   as a missing `for=`, `unknown`, or an obfuscated identifier ends the walk.
2. `X-Forwarded-For`. If `Forwarded` yields no client IP, Aastro walks this list from right to left using the same
   trust boundary.
3. `X-Real-IP`, when it contains a valid IP.
4. `RemoteAddr`, the peer address of the connection to Aastro.

Aastro skips any of these header fields named in `Connection`. Configure the trusted proxy to sanitize or overwrite
the client-supplied forwarding headers it passes to Aastro.

**Rate limiter.** The limiter uses the client IP resolved above.

## Flows

A flow defines how an incoming request is matched, processed, and dispatched to upstreams.

```yaml
flows:
  - path: /api/v1/users/{user_id}
    method: GET
    aggregation:
      strategy: merge
      best_effort: true
      on_conflict:
        policy: prefer
        prefer_upstream: users
    upstreams:
      - name: users
        hosts: http://user-service.local
        path: /users/{user_id}
      - name: stats
        hosts: http://stats-service.local
        path: /users/{user_id}/stats
```

```yaml
# Streaming flow - no aggregation
flows:
  - path: /api/v1/events/{user_id}
    method: GET
    streaming: true
    upstreams:
      - name: events
        hosts: http://event-service.local
        path: /events/{user_id}
```

| Field         | Type   | Required        | Default | Description                                                                            |
|---------------|--------|-----------------|---------|-----------------------------------------------------------------------------------------|
| `path`        | string | true            | -       | URL path to match. Supports `{param}` path parameters                                   |
| `method`      | string | true            | -       | HTTP method: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS`, `QUERY`                 |
| `streaming`   | bool   | false           | `false` | Enable unbuffered streaming proxy mode. See [Streaming](#streaming)                     |
| `aggregation` | object | if >1 upstream  | -       | Aggregation configuration. Only required for flows with more than one upstream - see below |
| `request_body` | object | false | - | Size and buffering settings for non-streaming flows |

A flow with exactly one upstream never reads `aggregation`, streaming or not - it is dispatched by its own proxy path
instead of the aggregator. See [Single-Upstream Flows](../response-format#single-upstream-flows-proxy-mode) for how its
response differs from a multi-upstream flow's.

### Request Body

Before a non-streaming flow calls an upstream, Aastro reads the request body once and can replay it for fan-out and
retries. Set limits per flow:

```yaml
request_body:
  max_size: 16MiB
  memory_limit: 2MiB
```

| Field | Default | Description |
|---|---|---|
| `max_size` | `5MiB` | Maximum accepted body size. A larger body causes `413` before an upstream call |
| `memory_limit` | Unset | Body sizes above this threshold spill to a temporary file in [`gateway.server.temp_dir`](server-admin#server). Omit the field to buffer in memory up to `max_size`. An explicit value must be positive and smaller than `max_size` |

Sizes are integers in bytes, optionally suffixed with `B`, `KB`, `MB`, `GB`, `KiB`, `MiB`, or `GiB`.
The configuration loader accepts `read_timeout` and defaults it to `gateway.server.timeout`, but the current request
pipeline does not enforce a separate per-flow read deadline. The server read timeout still applies to buffered flows.

Streaming flows bypass these body limits and buffering. See [Streaming & SSE](../streaming).

### Aggregation

| Field                                     | Type   | Required  | Default     | Description                                                   |
|-------------------------------------------|--------|-----------|-------------|-----------------------------------------------------------------|
| `aggregation.strategy`                    | string | true      | -           | `merge`, `array`, `namespace`, or `jq`                              |
| `aggregation.expression`                  | string | if jq     | -           | A jq expression compiled at configuration load               |
| `aggregation.best_effort`                 | bool   | false     | `false`     | Return partial results when some upstreams fail               |
| `aggregation.on_conflict.policy`          | string | if merge  | -           | Set explicitly to `overwrite`, `first`, `error`, or `prefer` |
| `aggregation.on_conflict.prefer_upstream` | string | if prefer | -           | Name of the upstream whose values win on collision            |

Starting in 0.14.0, `best_effort: true` returns `200 OK` with `Result-Partial: ?1` when some upstreams fail
and at least one succeeds. The body is derived from the successful upstreams using the selected strategy. With `best_effort: false`, any upstream failure produces a
[Problem Details response](../response-format#problem-details). See [Response Format](../response-format#multi-upstream-aggregating-flows)
for the full behavior.

### Aggregation Strategies

| Strategy    | Description                                                                                                                 |
|-------------|-------------------------------------------------------------------------------------------------------------------------------|
| `merge`     | Merges JSON objects from all upstreams into a single flat object. All upstreams must return a JSON object at the root level |
| `array`     | Wraps each upstream response as an element in a JSON array, preserving order                                                |
| `namespace` | Places each upstream response under a key equal to the upstream `name`: `{"users": {...}, "stats": {...}}`                  |
| `jq` | Evaluates an expression over the successful response bodies by upstream name. |

**merge:** `merge` requires all upstream responses to be JSON objects (`{}`). If any upstream returns a JSON
array or primitive, it is treated as a malformed response. With `best_effort: true` such a response contributes an
`UPSTREAM_MALFORMED` error but does not stop aggregation.

**namespace:** if an upstream returns a `null` body (empty response with no content), its key is written as
`null` rather than omitted. This makes missing upstream data explicit rather than invisible.

### jq expressions

`jq` builds one JSON value from an object keyed by upstream name. Names must be unique within the flow.
Empty successful bodies are available as `null`. Failed upstreams are absent from the object.
An invalid JSON body counts as a failed upstream.

```yaml
aggregation:
  strategy: jq
  best_effort: true
  expression: |
    {
      customer: .profile.name,
      order_count: (
        if has("orders") then (.orders.items | length)
        else null
        end
      )
    }
```

With a successful `profile` response for Ada and two orders, the body is
`{"customer":"Ada","order_count":2}`. If `orders` fails, the body is
`{"customer":"Ada","order_count":null}` with `200 OK` and `Result-Partial: ?1`.
An empty successful order list gives `0`.

Aastro skips the expression when every upstream fails, or when any upstream fails
with `best_effort: false`. Expressions can run for up to one second and must produce
exactly one JSON value of at most 16 MiB. An evaluation error, timeout, or invalid
result yields `500` Problem Details.

### Conflict Policies (merge only)

| Policy      | Description                                                                                         |
|-------------|-------------------------------------------------------------------------------------------------------|
| `overwrite` | The last upstream to set a key wins                                                                 |
| `first`     | The first upstream to set a key wins; later values are ignored                                      |
| `error`     | Any key collision immediately returns `409 Conflict` with no data                                   |
| `prefer`    | The value from `prefer_upstream` always wins on collision; order of other upstreams does not matter |

For a multi-upstream merge flow using `prefer`, `prefer_upstream` must match the name of an upstream in that flow.
Aastro resolves the name when it builds the router during startup.

### Streaming

When `streaming: true`, the flow proxies the request directly to a single upstream without reading the body into
memory or aggregating the response. The response body is streamed chunk-by-chunk to the client.

- Requires exactly one upstream - configuration validation rejects multiple upstreams
- Omit `aggregation` for streaming. A supplied block is still validated but has no effect at runtime
- Request-phase plugins still run before the upstream call
- Response-phase plugins do **not** run - the body is already streaming by the time they would execute
- Designed for Server-Sent Events (SSE), chunked transfer, and any long-lived HTTP connection

See [Streaming & SSE](../streaming) for the full guide. A non-streaming flow with exactly one upstream is *also* proxied
rather than aggregated, just buffered - see [Single-Upstream Flows](../response-format#single-upstream-flows-proxy-mode).
