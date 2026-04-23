"""General proxy scanner — scores any candidate column against protected attributes by normalized MI."""
from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.metrics import mutual_info_score

from app.schemas import ProxyDetectionResult
from app.metrics.indian import _entropy, _guess_kind


def scan_proxies(
    df: pd.DataFrame,
    protected_columns: list[str],
    candidate_columns: list[str],
    threshold: float = 0.15,
    bins: int = 20,
) -> list[ProxyDetectionResult]:
    """For each candidate × protected pair, compute normalized MI. Flag pairs above threshold."""
    out: list[ProxyDetectionResult] = []
    for cand in candidate_columns:
        if cand not in df.columns:
            continue
        cand_enc = _encode(df[cand], bins)
        for prot in protected_columns:
            if prot not in df.columns or prot == cand:
                continue
            prot_enc = pd.Categorical(df[prot].astype(str)).codes
            mi = float(mutual_info_score(cand_enc, prot_enc))
            denom = min(_entropy(cand_enc), _entropy(prot_enc)) or 1.0
            nmi = mi / denom
            if nmi >= threshold:
                out.append(
                    ProxyDetectionResult(
                        column=cand,
                        suspected_proxy_for=_guess_kind(prot),
                        mutual_information=mi,
                        normalized_mi=nmi,
                        evidence=(
                            f"'{cand}' shares normalized MI = {nmi:.3f} with protected attribute '{prot}'. "
                            f"Consider removing or debiasing this feature."
                        ),
                    )
                )
    return sorted(out, key=lambda r: r.normalized_mi, reverse=True)


def _encode(series: pd.Series, bins: int) -> np.ndarray:
    if pd.api.types.is_numeric_dtype(series) and series.nunique() > bins:
        return pd.cut(series, bins=bins, labels=False, duplicates="drop").fillna(-1).astype(int).to_numpy()
    return pd.Categorical(series.astype(str)).codes
