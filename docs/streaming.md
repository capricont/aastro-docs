---
id: streaming
title: Streaming & SSE
description: Streaming proxy mode for SSE and chunked transfer
slug: /streaming
---

# Streaming & SSE

Streaming mode proxies a request directly to a single upstream without buffering the body or aggregating the response. The upstream response is streamed chunk-by-chunk to the client as it arrives.

This is the correct mode for:

- **Server-Sent Events (SSE)** - long-lived connections where the server pushes events over time
- **Chunked transfer encoding** - large responses streamed without a known `Content-Length`
- **Any response where buffering is unacceptable** - AI streaming APIs, live data feeds, file downloads

A [buffered single-upstream flow](response-format#single-upstream-flows-proxy-mode) already preserves the status and
body of a successful upstream response. Streaming delivers the body incrementally as it arrives.

## Configuration

```yaml
flows:
  - path: /api/events/{user_id}
    method: GET
    streaming: true
    upstreams:
      - name: stream
        hosts: http://stream-service.local
        path: /events/{user_id}
        forward_params: ["user_id"]
        forward_headers: ["Authorization", "Last-Event-ID"]
```

| Constraint | Details |
|---|---|
| Exactly one upstream | Streaming does not support fan-out. Configuration validation rejects flows with multiple upstreams |
| `aggregation` optional | Omit `aggregation`. A supplied block is validated as usual but has no effect at runtime |
| Request plugins run | Plugins with `PluginTypeRequest` execute normally before the upstream call |
| Response plugins do not run | The response body is already streaming by the time response plugins would execute |

## How It Works

The streaming pipeline differs from the standard flow in several ways:

**No gateway body buffering.** For non-streaming flows, Aastro buffers the request body in memory or spills it to
disk when a [memory limit](configuration/routing-flows#request-body) is configured. The streaming proxy passes the
request body directly to the upstream, bypassing those per-flow size and buffering settings. It uses the parsed
incoming content length for that body. The outgoing HTTP transport handles transfer framing.

**Incremental writes.** Aastro copies the upstream response with a 16 KiB buffer and calls `Flush()` after each
write when the underlying `ResponseWriter` supports it. The HTTP server handles framing for the client's protocol.

**Content-Length removed.** The streaming proxy removes upstream `Content-Length` before writing response headers. The downstream HTTP server handles framing.

**Hop-by-hop headers stripped.** Starting in 0.14.0, Aastro filters hop-by-hop headers and fields named in
`Connection` in both directions. Streaming uses the same [request header forwarding rules](configuration/upstreams#request-header-forwarding)
as buffered flows.

**Double-write protection.** A `trackingWriter` wrapper tracks whether `WriteHeader` or `Write` have already been called. If the upstream errors after the response headers or body have been written, Aastro skips the fallback Problem Details response described below - headers are already sent and the connection state cannot be rolled back.

## SSE-Specific Considerations

For a proper SSE setup, the upstream should set these response headers:

```
Content-Type: text/event-stream
Cache-Control: no-cache
```

`Cache-Control: no-cache` asks caches to revalidate before reuse. Configure proxy buffering separately so events can
reach the client incrementally.

If aastro runs behind nginx, the upstream should also set:

```
X-Accel-Buffering: no
```

This disables nginx's proxy buffer for the connection. Aastro forwards this header unchanged.

**Reconnection support.** When an `EventSource` connection is dropped, browsers automatically reconnect and include the `Last-Event-ID` header with the ID of the last received event. To support seamless resumption, forward this header to the upstream:

```yaml
forward_headers: ["Last-Event-ID"]
```

## Response Format

The streaming proxy forwards the upstream status and streams the body without an envelope. It removes hop-by-hop
headers and `Content-Length`. It does not add `X-Request-ID` or `X-Request-Fingerprint`. See
[Response Headers](response-format#response-headers).

If the upstream call fails *before anything has been written to the client* - connection refused, DNS failure, the
call erroring out immediately - Aastro falls back to a `502` [Problem Details](response-format#problem-details)
response (`UPSTREAM_UNAVAILABLE`). Once response headers or body have been written, that fallback is no longer possible
(see Double-write protection above): the connection simply ends, and the client has to treat a truncated body as a
failure on its own.

## Timeouts

The per-upstream `timeout` does not apply to streaming. Aastro attempts to clear the data listener's read and write
deadlines for the stream. Transport timeouts and any deadlines imposed by the upstream, client, or intermediate
proxies can still apply. A client disconnect cancels the request context.

To protect against abandoned upstream connections, rely on the upstream service's own keep-alive and idle timeout settings.
