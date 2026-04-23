"""FastAPI entrypoint for the fairness engine.

Exposed as a localhost worker to the Node backend. Not publicly reachable.
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone

import aif360
import fairlearn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.data_loader import load_dataset
from app.metrics.core import compute_core_metrics
from app.metrics.indian import (
    intersectional_disparity,
    language_conditional_disparity,
    pincode_proxy_scan,
)
from app.metrics.proxy import scan_proxies
from app.schemas import (
    FairnessReport,
    HealthResponse,
    MetricsRequest,
    ProxyScanRequest,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("nyaya.fairness")

app = FastAPI(
    title="NyayaAI Fairness Engine",
    version=__version__,
    description="Deterministic fairness metrics. Internal worker — not for direct public access.",
)

# Only localhost — this worker is behind the Node backend.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:8080", "http://localhost:8080"],
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        versions={
            "nyaya": __version__,
            "aif360": aif360.__version__,
            "fairlearn": fairlearn.__version__,
        },
    )


@app.post("/v1/metrics", response_model=FairnessReport)
async def metrics(req: MetricsRequest) -> FairnessReport:
    try:
        df = load_dataset(req.dataset_ref, sample_limit=req.sample_limit)
    except Exception as e:
        raise HTTPException(400, f"Failed to load dataset: {e}") from e

    missing = [c for c in [req.target_column, *[a.column for a in req.protected_attributes]] if c not in df.columns]
    if missing:
        raise HTTPException(400, f"Columns not in dataset: {missing}")

    per_attribute = {}
    for attr in req.protected_attributes:
        per_attribute[attr.column] = compute_core_metrics(
            df, req.target_column, req.positive_label, attr, req.predictions_column
        )

    intersectional = None
    if req.intersectional_axes and len(req.intersectional_axes) >= 2:
        intersectional = intersectional_disparity(
            df, req.target_column, req.positive_label, req.intersectional_axes
        )

    proxies = []
    if req.pincode_column:
        proxies.extend(
            pincode_proxy_scan(
                df,
                pincode_column=req.pincode_column,
                protected_columns=[a.column for a in req.protected_attributes],
            )
        )

    language_conditional = None
    if req.language_column and req.protected_attributes:
        first = req.protected_attributes[0]
        language_conditional = language_conditional_disparity(
            df,
            req.target_column,
            req.positive_label,
            req.language_column,
            first.column,
            first.privileged_values,
            first.unprivileged_values,
        )

    return FairnessReport(
        per_attribute=per_attribute,
        intersectional=intersectional,
        proxies=proxies,
        language_conditional=language_conditional,
        computed_at=datetime.now(timezone.utc).isoformat(),
        library_versions={
            "aif360": aif360.__version__,
            "fairlearn": fairlearn.__version__,
            "nyaya": __version__,
        },
    )


@app.post("/v1/proxy-scan")
async def proxy_scan(req: ProxyScanRequest):
    df = load_dataset(req.dataset_ref, sample_limit=req.sample_limit)
    return scan_proxies(df, req.protected_columns, req.candidate_columns)
