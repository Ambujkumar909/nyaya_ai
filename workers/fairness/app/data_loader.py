"""Load datasets from gs://, https://, or local paths. Returns a pandas DataFrame."""
from __future__ import annotations

import io
import os
from pathlib import Path

import pandas as pd


def load_dataset(ref: str, sample_limit: int | None = None) -> pd.DataFrame:
    """Supports gs://bucket/key, http(s)://, and local file paths."""
    if ref.startswith("gs://"):
        from google.cloud import storage

        bucket_name, _, blob_path = ref[len("gs://"):].partition("/")
        client = storage.Client()
        blob = client.bucket(bucket_name).blob(blob_path)
        data = blob.download_as_bytes()
        df = _read_bytes(data, blob_path)
    elif ref.startswith(("http://", "https://")):
        df = pd.read_csv(ref) if ref.endswith(".csv") else pd.read_parquet(ref)
    else:
        path = Path(ref)
        if not path.exists():
            raise FileNotFoundError(f"Dataset not found: {ref}")
        df = _read_path(path)

    if sample_limit and len(df) > sample_limit:
        df = df.sample(n=sample_limit, random_state=42).reset_index(drop=True)
    return df


def _read_bytes(data: bytes, hint: str) -> pd.DataFrame:
    if hint.endswith(".parquet"):
        return pd.read_parquet(io.BytesIO(data))
    return pd.read_csv(io.BytesIO(data))


def _read_path(path: Path) -> pd.DataFrame:
    if path.suffix == ".parquet":
        return pd.read_parquet(path)
    if path.suffix in {".csv", ".tsv"}:
        sep = "\t" if path.suffix == ".tsv" else ","
        return pd.read_csv(path, sep=sep)
    raise ValueError(f"Unsupported file type: {path.suffix}")
