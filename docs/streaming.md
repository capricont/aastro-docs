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

A plain single-upstream flow already forwards the upstream's response verbatim on success - see
[Single-Upstream Flows](response-format#single-upstream-flows-proxy-mode). Streaming goes one step further: it never
buffers the body at all, so the response reaches the client incrementally instead of only after the full upstream
answer has arrived. Reach for streaming specifically when that incremental delivery matters, not just for an
unwrapped response.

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
request body directly to the upstream, bypassing those per-flow size and buffering settings. It copies the
request's content length and transfer-encoding metadata to the outgoing request.

**Chunked streaming.** The upstream response body is copied to the client in 16 KiB chunks. After each chunk is written, `Flush()` is called if the underlying `ResponseWriter` supports it. This ensures events reach the client immediately rather than accumulating in a buffer.

**Content-Length removed.** The streaming proxy removes upstream `Content-Length` before writing response headers. The downstream HTTP server handles framing.

**Hop-by-hop headers stripped.** `Connection`, `Transfer-Encoding`, `Keep-Alive`, `TE`, `Upgrade`, and other hop-by-hop headers are removed from the upstream response before forwarding to the client. All other upstream headers - including `Content-Type`, `Cache-Control`, and `X-Accel-Buffering` - are forwarded verbatim.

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
