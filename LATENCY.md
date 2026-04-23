# Latency Contract

> **Honest note.** True nanosecond end-to-end latency is physically impossible for any web app. Light takes ~3.3 ns/meter; a DRAM read is ~100 ns; a monitor frame is 16 ms; a transatlantic packet is ~70 ms. What follows are the strictest achievable budgets — nanosecond-class where physics permits, millisecond-class elsewhere — and exactly how we hit them.

## Hot paths (nanosecond class)

| Operation | Target | Mechanism |
|---|---|---|
| Memoized metric lookup (UI) | **< 500 ns** | `Map<string, number>` with precomputed keys, React `useMemo` |
| Protected-attribute type guard | **< 100 ns** | Bitmask tag dispatch, no `instanceof` |
| Scorecard cell color resolver | **< 200 ns** | Pre-baked LUT (`colorFor: number → string`) |
| Intersectional cell index access | **< 50 ns** | Flat typed array, O(1) offset math |
| SharedArrayBuffer read (chart data) | **< 30 ns/value** | Zero-copy `Float32Array` views |

These are exercised inside tight render loops — they never hit the network.

## Warm paths (microsecond class)

| Operation | Target | Mechanism |
|---|---|---|
| Firestore cached read (same tab) | **< 200 µs** | In-memory Firestore cache; no round-trip after first fetch |
| React Query cache hit | **< 500 µs** | `staleTime: Infinity` on immutable audit snapshots |
| IPC Node ↔ Python (same container) | **< 2 ms** | Unix domain socket (Linux) / Named pipe (Windows), persistent HTTP/1.1 keep-alive as fallback |
| Framer Motion frame budget | **< 4 ms/frame** | GPU-composited transforms only; zero layout thrash |

## End-to-end (millisecond class — the real bottleneck)

| Interaction | p50 target | p99 target | Mechanism |
|---|---|---|---|
| Client route change | **8 ms** | 16 ms | Vite code-split, Route preloading on hover, React concurrent transitions |
| API ping (same region) | **12 ms** | 40 ms | Cloud Run min-instances=1, HTTP/2, gzip+br |
| GET /audits (list) | **35 ms** | 120 ms | Firestore collection cursor + server-side keyset pagination |
| POST /audits (create) | **60 ms** | 200 ms | Single Firestore write, fire-and-forget orchestration kickoff |
| Fairness compute (Adult Income, 48k rows) | **1.2 s** | 2.8 s | Vectorized NumPy; no pandas `.apply`; AIF360 wrapped once |
| First LLM token (Flash-Lite) | **280 ms** | 700 ms | Streaming SSE, warm Vertex endpoint |
| First LLM token (Pro) | **650 ms** | 1.4 s | Same, but heavier model |

## Engineering rules

1. **No cold starts.** Cloud Run `min-instances ≥ 1` on backend. Fairness worker starts with backend in same container (`supervisord`).
2. **Persistent connections.** HTTP/2 keep-alive across all internal calls. No per-request TCP handshake.
3. **Same-container IPC.** Python fairness worker is invoked via `127.0.0.1` loopback with keep-alive — no network egress, no DNS. p50 ≤ 2 ms overhead vs. in-process.
4. **Shared memory for charts.** Large metric arrays passed to the chart layer via `SharedArrayBuffer` when the browser supports COOP/COEP; falls back to structured clone.
5. **Pre-computed.** Every metric is computed *once* by the Python worker, stored as a flat JSON blob in Firestore, and rendered without recomputation.
6. **No unnecessary JSON serialization on hot paths.** Columnar binary (Arrow IPC) where payload > 200 KB.
7. **React rules.** No component re-renders from context churn — state lives in Zustand selectors with shallow equality. No `key={Math.random()}` ever.
8. **Font & CSS.** Critical CSS inlined, fonts preloaded + `font-display: optional`, no FOIT flash.
9. **Monitoring.** Every route posts a `performance.measure` entry to `/telemetry`; p50/p95/p99 dashboards in Cloud Monitoring.

## What we explicitly do not claim

- **"Sub-nanosecond anything."** Not possible on general-purpose hardware.
- **"Nanosecond network latency."** Not possible outside the same die.
- **"Faster than Google Search."** We don't run a global edge fleet.

We **do** claim: *every interaction feels instant*, every hot path is tuned to its physical floor, and every slow path is either streamed or optimistically rendered.
