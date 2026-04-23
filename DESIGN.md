# NyayaAI — Design System

## Architecture: Modular Monolith

```
nyaya-ai/
├── apps/
│   ├── web/              Vite + React 18 + TS + Tailwind + shadcn/ui + Magic UI + Framer Motion
│   └── backend/          Express modular monolith. Modules: auth, audits, orchestration, llm, fairness, storage
├── workers/
│   └── fairness/         Python 3.11 FastAPI engine (AIF360 + Fairlearn + Indian metrics).
│                         Internal worker — deployed alongside backend, invoked over localhost HTTP.
├── packages/
│   └── shared-types/     TypeScript types shared across web + backend
├── evals/                Golden-set evaluations for LLM nodes
├── infra/                Cloud Run deploy manifests (one service: backend + fairness worker)
└── datasets/             Adult Income for demo
```

**One backend deployable.** Node Express + Python worker ship in the same container (multi-stage Dockerfile). No Pub/Sub, no cross-service networking — the fairness engine is invoked via `http://127.0.0.1:8081` from the Node orchestrator. Simple, fast, modular.

## Module boundaries (backend)

```
apps/backend/src/
├── index.ts
├── server.ts
├── config.ts
├── modules/
│   ├── auth/             Firebase Auth middleware
│   ├── audits/           REST routes + Firestore persistence
│   ├── orchestration/    LangGraph: ingest → detect → confirm → metrics → root-cause → report
│   │   ├── graph.ts
│   │   ├── state.ts
│   │   └── nodes/
│   ├── llm/              Gemini router (Pro / Flash / Flash-Lite) with retry + fallback
│   ├── fairness/         Thin HTTP client → workers/fairness
│   ├── storage/          GCS uploads + BigQuery connector
│   └── firestore/        Admin client + checkpointer
└── lib/                  Shared helpers (logger, errors, validation)
```

Modules communicate through typed interfaces, not by importing each other's internals. The orchestration module depends on llm + fairness + firestore through their public APIs only.

## Design language: **"Saffron Dusk"**

No blue. The palette is inspired by Indian justice imagery — saffron at dawn, emerald for balance, crimson for alarm — layered on obsidian for calm focus.

### Palette

| Token | Hex | Use |
|---|---|---|
| `--bg` | `#0A0A0B` | App background (obsidian) |
| `--bg-elevated` | `#131315` | Cards, panels |
| `--bg-overlay` | `#1C1C20` | Popovers, dropdowns |
| `--border` | `#27272A` | Subtle dividers |
| `--border-strong` | `#3F3F46` | Interactive outlines |
| `--fg` | `#F5F1E8` | Primary text (warm cream) |
| `--fg-muted` | `#A1A1AA` | Secondary text |
| `--fg-subtle` | `#71717A` | Tertiary text |
| `--primary` | `#F59E0B` | Saffron — primary action |
| `--primary-hover` | `#FBBF24` | Hover state |
| `--primary-fg` | `#0A0A0B` | Text on saffron |
| `--accent` | `#10B981` | Emerald — fair / balanced state |
| `--warning` | `#F97316` | Orange — attention |
| `--danger` | `#E11D48` | Crimson — bias detected |
| `--info` | `#A78BFA` | Lavender — neutral info (replaces blue) |

### Gradients

- **Saffron Dawn** — `linear-gradient(135deg, #F59E0B 0%, #E11D48 100%)` (hero CTA, scorecard ring)
- **Emerald Calm** — `linear-gradient(135deg, #10B981 0%, #F59E0B 100%)` (fair-state badges)
- **Obsidian Mist** — `radial-gradient(ellipse at top, #1C1C20 0%, #0A0A0B 70%)` (section bg)

### Typography

- UI: **Inter Variable** (400, 500, 600, 700)
- Display: **Instrument Serif** (italic, for headlines — gives it editorial gravitas)
- Mono: **JetBrains Mono** (code, metrics)
- Devanagari / Tamil / Bengali: **Noto Sans Devanagari / Tamil / Bengali** (multilingual reports)

### Motion

- **Framer Motion** for layout/route transitions (spring damping 18–22, stiffness 180–260).
- **Magic UI** primitives: Animated Beam on hero, Shimmer Button for primary CTA, Number Ticker for metric reveals, Marquee for trust strip, Bento Grid for feature section, Particles on hero, Dot Pattern on section backgrounds.
- **View Transitions API** (Chromium) for page crossfades — progressive enhancement, gracefully degrades to Framer.
- **Entrance rule**: stagger children at 40 ms intervals, opacity 0→1 + y:8→0, `ease [0.22, 1, 0.36, 1]`.
- **60 fps budget** — no layout animations on lists > 30 items; use `will-change: transform` sparingly.

### Latency budgets (honest targets, not "nanoseconds")

| Interaction | Target p50 | How |
|---|---|---|
| Page nav (client-side) | < 16 ms | React Router + preloaded routes, Vite code-split, React Query cache |
| First paint (cold) | < 800 ms | Static HTML shell, critical CSS inline, preconnect to backend |
| API read (GET /audits) | < 50 ms | Firestore cached reads + HTTP/2 + compressed JSON |
| LLM streaming first token | < 400 ms | Vertex AI streaming, Flash-Lite for quick nodes |
| Fairness compute (100k rows) | < 3 s | Vectorized NumPy in the worker, in-process call over localhost |
| Scorecard render | < 80 ms | Recharts + memoized computations, no blocking main-thread work |

Physics limits nanosecond latency; we target *perceptual* instant response — under 100 ms feels free, under 16 ms feels native.

## Accessibility

- WCAG AA contrast on every token pair. Saffron on obsidian = 10.1:1.
- `prefers-reduced-motion` — all Framer variants fall back to opacity-only.
- Full keyboard nav; visible focus rings in `--primary`.
- All charts paired with a data table for screen readers.
