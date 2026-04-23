"""Load datasets from local paths or http(s). Returns a pandas DataFrame."""
from __future__ import annotations

from pathlib import Path

import pandas as pd


def load_dataset(ref: str, sample_limit: int | None = None) -> pd.DataFrame:
    """Supports http(s):// URLs and local file paths (csv / tsv / parquet)."""
    if ref.startswith(("http://", "https://")):
        df = pd.read_csv(ref) if ref.endswith(".csv") else pd.read_parquet(ref)
    else:
        path = Path(ref)
        if not path.exists():
            raise FileNotFoundError(f"Dataset not found: {ref}")
        df = _read_path(path)

    if sample_limit and len(df) > sample_limit:
        df = df.sample(n=sample_limit, random_state=42).reset_index(drop=True)
    return df


def _read_path(path: Path) -> pd.DataFrame:
    if path.suffix == ".parquet":
        return pd.read_parquet(path)
    if path.suffix in {".csv", ".tsv"}:
        sep = "\t" if path.suffix == ".tsv" else ","
        return pd.read_csv(path, sep=sep)
    raise ValueError(f"Unsupported file type: {path.suffix}")
