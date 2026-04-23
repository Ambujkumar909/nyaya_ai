"""Indian fairness layer — the differentiator.

1. Caste-stratified intersectional disparate impact (gender × caste × religion etc.)
2. Pincode-as-proxy detection via mutual information with protected attributes
3. Language-conditional disparity (does DI change across Hindi/Tamil/Bengali speakers?)

These are deterministic statistical computations. Gemini never touches this math.
"""
from __future__ import annotations

from itertools import product

import numpy as np
import pandas as pd
from sklearn.metrics import mutual_info_score

from app.schemas import (
    IntersectionalCell,
    IntersectionalResult,
    LanguageConditionalDisparity,
    ProxyDetectionResult,
)


def intersectional_disparity(
    df: pd.DataFrame,
    target_column: str,
    positive_label,
    axes: list[str],
    min_cell_size: int = 30,
) -> IntersectionalResult:
    """Compute positive rate and DI vs. reference for every (axis_1 × axis_2 × ...) combination.

    Reference group = the cell with the HIGHEST positive rate (privileged-by-outcome).
    This is stricter than picking a group by name — it surfaces who is actually benefiting.
    """
    if not axes:
        raise ValueError("intersectional_disparity requires at least one axis")

    y = (df[target_column] == positive_label).astype(int)
    groups = df.groupby(axes, observed=True, dropna=False)

    cells: list[IntersectionalCell] = []
    rates: dict[tuple, float] = {}
    for key, idx in groups.groups.items():
        subset = y.loc[idx]
        n = len(subset)
        if n < min_cell_size:
            continue
        rate = float(subset.mean())
        key_tuple = key if isinstance(key, tuple) else (key,)
        rates[key_tuple] = rate
        cells.append(
            IntersectionalCell(
                groups={ax: _coerce(v) for ax, v in zip(axes, key_tuple)},
                positive_rate=rate,
                sample_size=n,
                disparate_impact_vs_reference=0.0,  # filled in below
            )
        )

    if not cells:
        raise ValueError(
            f"No intersectional cells meet min_cell_size={min_cell_size}. Reduce threshold or widen data."
        )

    ref_key = max(rates, key=rates.get)
    ref_rate = rates[ref_key]
    for cell in cells:
        key_tuple = tuple(cell.groups[ax] for ax in axes)
        cell.disparate_impact_vs_reference = (
            rates[key_tuple] / ref_rate if ref_rate > 0 else 0.0
        )

    return IntersectionalResult(
        axes=axes,
        reference_group={ax: _coerce(v) for ax, v in zip(axes, ref_key)},
        cells=sorted(cells, key=lambda c: c.disparate_impact_vs_reference),
    )


def pincode_proxy_scan(
    df: pd.DataFrame,
    pincode_column: str,
    protected_columns: list[str],
    bins: int = 50,
) -> list[ProxyDetectionResult]:
    """Mutual information between pincode (binned by first 3 digits — PIN zone) and each protected attribute.

    Indian PIN codes encode region; first digit = zone, first 3 digits = sorting district.
    If MI(pincode_zone; caste) is high, the model may be learning caste via pincode.
    """
    results: list[ProxyDetectionResult] = []
    if pincode_column not in df.columns:
        return results

    pin = df[pincode_column].astype(str).str[:3]
    pin_enc = pd.Categorical(pin).codes

    for col in protected_columns:
        if col not in df.columns or col == pincode_column:
            continue
        prot_enc = pd.Categorical(df[col].astype(str)).codes
        mi = float(mutual_info_score(pin_enc, prot_enc))
        # Normalize by min(H(pin), H(prot)) — symmetric uncertainty, bounded [0,1]
        h_pin = _entropy(pin_enc)
        h_prot = _entropy(prot_enc)
        denom = min(h_pin, h_prot) or 1.0
        nmi = mi / denom
        if nmi > 0.15:  # conservative threshold
            results.append(
                ProxyDetectionResult(
                    column=pincode_column,
                    suspected_proxy_for=_guess_kind(col),
                    mutual_information=mi,
                    normalized_mi=nmi,
                    evidence=(
                        f"Pincode (zone prefix) shares normalized MI = {nmi:.3f} with '{col}'. "
                        f"A model trained on pincode without controls may learn '{col}' implicitly."
                    ),
                )
            )
    return results


def language_conditional_disparity(
    df: pd.DataFrame,
    target_column: str,
    positive_label,
    language_column: str,
    protected_column: str,
    privileged_values: list,
    unprivileged_values: list,
    min_cell_size: int = 50,
) -> list[LanguageConditionalDisparity]:
    """Does DI change across language subgroups? If yes, the model may be treating speakers unevenly."""
    out: list[LanguageConditionalDisparity] = []
    for lang, sub in df.groupby(language_column, observed=True, dropna=False):
        if len(sub) < min_cell_size:
            continue
        priv = sub[sub[protected_column].isin(privileged_values)]
        unpriv = sub[sub[protected_column].isin(unprivileged_values)]
        if len(priv) < min_cell_size // 2 or len(unpriv) < min_cell_size // 2:
            continue
        rp = (priv[target_column] == positive_label).mean()
        ru = (unpriv[target_column] == positive_label).mean()
        di = float(ru / rp) if rp > 0 else 0.0
        out.append(
            LanguageConditionalDisparity(
                language=str(lang),
                disparate_impact=di,
                sample_size=int(len(sub)),
            )
        )
    return out


def _entropy(codes: np.ndarray) -> float:
    _, counts = np.unique(codes, return_counts=True)
    p = counts / counts.sum()
    return float(-(p * np.log(p + 1e-12)).sum())


def _coerce(v):
    if isinstance(v, (np.integer,)):
        return int(v)
    if isinstance(v, (np.floating,)):
        return float(v)
    return str(v) if not isinstance(v, (str, int, float, bool)) else v


def _guess_kind(col: str):
    lc = col.lower()
    if "caste" in lc or "jati" in lc:
        return "caste"
    if "religion" in lc or "dharma" in lc:
        return "religion"
    if "gender" in lc or "sex" in lc:
        return "gender"
    if "age" in lc:
        return "age"
    if "lang" in lc or "mother_tongue" in lc:
        return "language"
    if "disab" in lc:
        return "disability"
    if "state" in lc or "region" in lc or "district" in lc:
        return "region"
    return "other"
