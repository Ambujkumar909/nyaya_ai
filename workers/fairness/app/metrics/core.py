"""Core fairness metrics — wraps AIF360 + Fairlearn for a single protected attribute.

Determinism: every metric is a pure function of the DataFrame and spec. No LLM calls.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from fairlearn.metrics import (
    MetricFrame,
    equalized_odds_difference,
    selection_rate,
)
from sklearn.metrics import confusion_matrix

from app.schemas import CoreFairnessMetrics, ProtectedAttributeSpec


def _binarize_label(series: pd.Series, positive_label) -> np.ndarray:
    return (series == positive_label).astype(int).to_numpy()


def _group_mask(series: pd.Series, values: list) -> np.ndarray:
    return series.isin(values).to_numpy()


def compute_core_metrics(
    df: pd.DataFrame,
    target_column: str,
    positive_label,
    attr: ProtectedAttributeSpec,
    predictions_column: str | None = None,
) -> CoreFairnessMetrics:
    """Compute DI, SPD, and (if predictions given) EOD/EOpp/AOD/Theil for one attribute."""
    y_true = _binarize_label(df[target_column], positive_label)
    priv_mask = _group_mask(df[attr.column], attr.privileged_values)
    unpriv_mask = _group_mask(df[attr.column], attr.unprivileged_values)

    # Use outcomes directly for base-rate metrics; use predictions for supervised metrics.
    scores = y_true if predictions_column is None else _binarize_label(df[predictions_column], positive_label)

    n_priv = int(priv_mask.sum())
    n_unpriv = int(unpriv_mask.sum())
    if n_priv == 0 or n_unpriv == 0:
        raise ValueError(
            f"Empty group for attribute '{attr.column}': priv={n_priv}, unpriv={n_unpriv}"
        )

    rate_priv = float(scores[priv_mask].mean())
    rate_unpriv = float(scores[unpriv_mask].mean())
    disparate_impact = rate_unpriv / rate_priv if rate_priv > 0 else 0.0
    statistical_parity_difference = rate_unpriv - rate_priv

    eod = eopp = aod = theil = None
    if predictions_column is not None:
        sensitive = np.where(priv_mask, "priv", np.where(unpriv_mask, "unpriv", "other"))
        keep = sensitive != "other"
        eod = float(
            equalized_odds_difference(y_true[keep], scores[keep], sensitive_features=sensitive[keep])
        )
        eopp = _equal_opportunity_diff(y_true[keep], scores[keep], sensitive[keep])
        aod = _average_odds_diff(y_true[keep], scores[keep], sensitive[keep])
        theil = _theil_index(scores[keep])

    return CoreFairnessMetrics(
        disparate_impact=disparate_impact,
        statistical_parity_difference=statistical_parity_difference,
        equalized_odds_difference=eod,
        equal_opportunity_difference=eopp,
        average_odds_difference=aod,
        theil_index=theil,
        base_rate_privileged=rate_priv,
        base_rate_unprivileged=rate_unpriv,
        sample_size_privileged=n_priv,
        sample_size_unprivileged=n_unpriv,
    )


def _tpr_fpr(y_true: np.ndarray, y_pred: np.ndarray) -> tuple[float, float]:
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()
    tpr = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    fpr = fp / (fp + tn) if (fp + tn) > 0 else 0.0
    return tpr, fpr


def _equal_opportunity_diff(y_true, y_pred, sensitive) -> float:
    tpr_p, _ = _tpr_fpr(y_true[sensitive == "priv"], y_pred[sensitive == "priv"])
    tpr_u, _ = _tpr_fpr(y_true[sensitive == "unpriv"], y_pred[sensitive == "unpriv"])
    return float(tpr_u - tpr_p)


def _average_odds_diff(y_true, y_pred, sensitive) -> float:
    tpr_p, fpr_p = _tpr_fpr(y_true[sensitive == "priv"], y_pred[sensitive == "priv"])
    tpr_u, fpr_u = _tpr_fpr(y_true[sensitive == "unpriv"], y_pred[sensitive == "unpriv"])
    return float(0.5 * ((fpr_u - fpr_p) + (tpr_u - tpr_p)))


def _theil_index(scores: np.ndarray) -> float:
    """Generalized entropy index (alpha=1) — same formulation AIF360 uses."""
    b = scores.astype(float) + 1.0  # shift to avoid log(0)
    mean = b.mean()
    if mean == 0:
        return 0.0
    ratio = b / mean
    return float(np.mean(ratio * np.log(ratio)))
