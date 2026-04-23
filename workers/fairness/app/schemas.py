"""Pydantic schemas — mirror packages/shared-types/src/index.ts."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

ProtectedAttributeKind = Literal[
    "gender", "caste", "religion", "age", "disability", "language", "region", "pincode", "other"
]


class ProtectedAttributeSpec(BaseModel):
    column: str
    kind: ProtectedAttributeKind
    privileged_values: list[str | int | float | bool]
    unprivileged_values: list[str | int | float | bool]


class MetricsRequest(BaseModel):
    dataset_ref: str = Field(..., description="Local path or http(s):// URL to CSV / parquet")
    target_column: str
    positive_label: str | int | float | bool
    protected_attributes: list[ProtectedAttributeSpec]
    predictions_column: str | None = Field(
        default=None,
        description="If present, compute supervised metrics (equalized odds etc.). If absent, only base-rate metrics.",
    )
    intersectional_axes: list[str] | None = None
    language_column: str | None = None
    pincode_column: str | None = None
    sample_limit: int | None = Field(default=None, ge=1000, le=10_000_000)


class CoreFairnessMetrics(BaseModel):
    disparate_impact: float
    statistical_parity_difference: float
    equalized_odds_difference: float | None = None
    equal_opportunity_difference: float | None = None
    average_odds_difference: float | None = None
    theil_index: float | None = None
    base_rate_privileged: float
    base_rate_unprivileged: float
    sample_size_privileged: int
    sample_size_unprivileged: int


class IntersectionalCell(BaseModel):
    groups: dict[str, str | int | float]
    positive_rate: float
    sample_size: int
    disparate_impact_vs_reference: float


class IntersectionalResult(BaseModel):
    axes: list[str]
    reference_group: dict[str, str | int | float]
    cells: list[IntersectionalCell]


class ProxyDetectionResult(BaseModel):
    column: str
    suspected_proxy_for: ProtectedAttributeKind
    mutual_information: float
    normalized_mi: float
    evidence: str


class LanguageConditionalDisparity(BaseModel):
    language: str
    disparate_impact: float
    sample_size: int


class FairnessReport(BaseModel):
    per_attribute: dict[str, CoreFairnessMetrics]
    intersectional: IntersectionalResult | None = None
    proxies: list[ProxyDetectionResult]
    language_conditional: list[LanguageConditionalDisparity] | None = None
    computed_at: str
    library_versions: dict[str, str]


class ProxyScanRequest(BaseModel):
    dataset_ref: str
    protected_columns: list[str]
    candidate_columns: list[str]
    sample_limit: int | None = 200_000


class HealthResponse(BaseModel):
    status: Literal["ok"]
    versions: dict[str, str]
