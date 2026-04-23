<div align="center">

<!-- logo -->
<br />

# NyayaAI

### Fairness auditing for Indian AI systems.

*Nyāya (न्याय) — Sanskrit for justice.*

<p>
  <img alt="License" src="https://img.shields.io/badge/license-Apache--2.0-F59E0B?style=flat-square" />
  <img alt="Stack" src="https://img.shields.io/badge/stack-React%20·%20Node%20·%20Python-F59E0B?style=flat-square" />
  <img alt="AI" src="https://img.shields.io/badge/AI-Gemini%202.5%20·%20AI%20Studio-10B981?style=flat-square" />
  <img alt="Firebase" src="https://img.shields.io/badge/Firebase-Spark%20(free)-FFCA28?style=flat-square" />
  <img alt="Hackathon" src="https://img.shields.io/badge/Google%20Solution%20Challenge-2026-E11D48?style=flat-square" />
</p>

<p><i>Built for Google Solution Challenge 2026.</i></p>

[**Live demo**](https://nyaya-ai.web.app) · [**Architecture**](./DESIGN.md) · [**Latency contract**](./LATENCY.md) · [**Pitch deck**](./NyayaAI_Pitch%20%20-%20v2.pptx)

</div>

---

## Why this exists

Every major fairness library on Earth ships with the same two protected attributes: **gender** and **race**. Deploy that in India and you'll miss the bias that actually matters — *caste*, *religion*, *pincode-as-proxy*, and *language-conditional disparity*.

NyayaAI is not another research library. It's a **production platform** that wraps AIF360 + Fairlearn, adds an Indian layer of deterministic fairness metrics, puts a human in the loop before any math runs, and produces scorecards + plain-English mitigation playbooks in **English, Hindi, Tamil, and Bengali**.

> **The rule:** math stays deterministic in Python. Gemini only explains and translates — it never decides fairness.

## What it does

### Three modules, one loop

|   | Module | What it does |
|---|---|---|
| **1** | **Dataset Auditor** | CSV upload or BigQuery connect. Auto-detects caste / religion / pincode proxies. Renders scorecard + intersectional heatmap. |
| **2** | **Model Auditor** | Probes any REST endpoint. Generates synthetic Indian-demographic test populations. Surfaces counterfactual pairs — *"denied female applicant, identical male profile approved."* |
| **3** | **Mitigation Copilot** | Gemini 2.5 Pro writes plain-English root cause + three ranked strategies + a downloadable pre-filled Python notebook. Re-audit closes the loop — scorecard turns green. |

### The Indian layer

On top of AIF360 / Fairlearn:

- **Caste-stratified intersectional disparate impact** — `gender × caste × religion`, referenced to the highest-benefiting cell, not the largest. Surfaces who is actually getting hurt.
- **Pincode-as-proxy detection** — normalized mutual information between PIN zone and each protected attribute. Flags cases where a model is learning caste through location with ~0.15 NMI threshold (conservative).
- **Language-conditional disparity** — stratifies DI across Hindi / Tamil / Bengali speakers. Often reveals bias that gender-only analyses miss.
- **Multilingual explanation** — reports translate to Devanagari, Tamil script, and Bengali. Technical terms kept in English for unambiguity.

## Architecture

**Modular monolith.** One Express backend. One deployable container. Python fairness engine runs as an internal loopback worker — zero network hops in production.

```
┌───────────────────────────────────────────────────────────────────────┐
│  apps/web · Vite + React 18 + Tailwind + Magic UI + Framer Motion      │
│    ├── "Saffron Dusk" theme (no blue, WCAG AA on every token)          │
│    └── React Query, Zustand, code-split routes, streaming LLM          │
└───────────────────────────────────────────────────────────────────────┘
                                   │  (HTTP/2, keep-alive)
                                   ▼
┌───────────────────────────────────────────────────────────────────────┐
│  apps/backend · Express (Node 20) — modular monolith                   │
│    ├── modules/auth         Firebase Auth middleware                   │
│    ├── modules/audits       REST + Firestore persistence               │
│    ├── modules/orchestration  LangGraph + Firestore checkpointer      │
│    │     ingest → detect → confirm [interrupt]                         │
│    │          → { fairness, proxy-scan }  (parallel)                   │
│    │          → root_cause (Pro) → multilingual (Flash) → persist      │
│    ├── modules/llm          Gemini router · Pro / Flash / Flash-Lite   │
│    │                        · retry + fallback on every node           │
│    ├── modules/fairness     Thin client → Python worker (loopback)     │
│    ├── modules/firebase     Admin SDK · Auth + Firestore + checkpointer│
│    └── data/uploads/        Local disk (zero cloud-storage billing)    │
└───────────────────────────────────────────────────────────────────────┘
                                   │  127.0.0.1 · HTTP keep-alive · <2ms
                                   ▼
┌───────────────────────────────────────────────────────────────────────┐
│  workers/fairness · Python 3.11 FastAPI — deterministic math only      │
│    ├── app/metrics/core.py       AIF360 + Fairlearn (DI, SPD, EOD, AOD)│
│    ├── app/metrics/indian.py     caste-intersectional, pincode-MI,     │
│    │                             language-conditional disparity         │
│    └── app/metrics/proxy.py      generic mutual-information scanner    │
└───────────────────────────────────────────────────────────────────────┘
```

**Zero-billing Google stack.** Firebase Auth (Spark) · Firestore (Spark) · Gemini 2.5 Pro / Flash / Flash-Lite via AI Studio API. No Vertex, no GCS, no BigQuery, no Cloud Run required. Runs entirely on the free tier.

## Design rules (non-negotiable)

1. **Math stays deterministic.** Every DI, SPD, EOD is computed in Python. Gemini never touches the numbers.
2. **Human in the loop.** Graph *interrupts* at `human_confirm` — no metric runs until a user signs off on the detected protected attributes.
3. **Multi-tier LLM routing.** Flash-Lite for classification, Flash for reasoning/translation, Pro only for root-cause + codegen. Every node has a retry + fallback to a lower tier.
4. **Every audit is resumable.** State checkpoints to Firestore on every transition. Close the tab, come back tomorrow, pick up where you left off.
5. **Multilingual by default.** Reports in EN / HI / TA / BN with appropriate Noto fonts.
6. **Honest latency.** We don't claim "nanosecond" end-to-end (see [LATENCY.md](./LATENCY.md)). We *do* tune every hot path to its physical floor.

## Layout

```
nyaya-ai/
├── apps/
│   ├── web/                  Vite + React 18 · Saffron Dusk theme
│   └── backend/              Express modular monolith (Node 20)
├── workers/
│   └── fairness/             Python 3.11 FastAPI · AIF360 + Fairlearn
├── packages/
│   └── shared-types/         TypeScript types shared across web + backend
├── evals/
│   └── golden-sets/          50 hand-labeled cases per LLM node
├── infra/
│   ├── Dockerfile            Multi-stage: Node backend + Python worker, one image
│   └── cloud-run/            Deploy manifests
├── scripts/
│   └── demo-adult.ts         End-to-end demo on Adult Income dataset
├── datasets/adult/           Adult Income + README
├── DESIGN.md                 Theme tokens, motion rules, module boundaries
├── LATENCY.md                Honest per-operation latency contract
└── README.md                 You are here
```

## Getting started

### Prerequisites

- Node 20+, pnpm 9+
- Python 3.11
- Firebase project on **Spark (free) plan** — Auth + Firestore enabled
- Gemini API key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey) (free)

### Local dev

```bash
pnpm install
cp .env.example .env                  # fill FIREBASE_PROJECT_ID + GEMINI_API_KEY
cp apps/web/.env.example apps/web/.env 2>/dev/null || true   # Firebase web SDK config

# One terminal: fairness worker
cd workers/fairness
python -m venv .venv && source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8081

# Another terminal: backend
pnpm dev:backend

# Another terminal: web
pnpm dev:web
```

Open **http://localhost:3000**, sign in with Google, upload the Adult Income CSV.

### Run the end-to-end demo

```bash
pnpm demo:adult
```

Walks the full pipeline: ingest → detect → (auto-confirm) → metrics → root cause → multilingual report. Prints the scorecard to your terminal and saves the audit doc to Firestore.

### Run the tests

```bash
pnpm test          # TypeScript unit tests (web + backend)
pnpm test:py       # Python fairness tests (AIF360 + Indian metrics)
pnpm evals         # Golden-set LLM evaluations (50 cases × 4 nodes)
```

## Deploy

```bash
# Build one image containing Node backend + Python worker
docker build -t nyaya-ai:latest -f infra/Dockerfile .

# Push + deploy
gcloud run deploy nyaya-ai \
  --image asia-south1-docker.pkg.dev/$PROJECT/nyaya/nyaya-ai:latest \
  --region asia-south1 \
  --min-instances 1 \
  --memory 2Gi --cpu 2
```

## Roadmap

- [x] Dataset Auditor — CSV end-to-end
- [x] Caste-intersectional · pincode-proxy · language-conditional metrics
- [x] Multilingual reports (EN / HI / TA / BN)
- [ ] Model Auditor — REST endpoint probing + synthetic populations
- [ ] Mitigation Copilot — notebook codegen + re-audit loop
- [ ] BigQuery connector for datasets > 10 GB
- [ ] Slack / Email digests for scheduled audits
- [ ] Public "fairness benchmarks" registry

## Contributing

PRs welcome. Open an issue first for non-trivial changes. See [DESIGN.md](./DESIGN.md) for module boundaries and the theme system.

## License

Apache 2.0 — see [LICENSE](./LICENSE).

---

<div align="center">

**Built with conviction by [@Ambujkumar909](https://github.com/Ambujkumar909).**

*If this saves one model from shipping biased, we've done our job.*

</div>
