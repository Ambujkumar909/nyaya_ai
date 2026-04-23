import numpy as np
import pandas as pd
import pytest

from app.metrics.core import compute_core_metrics
from app.schemas import ProtectedAttributeSpec


@pytest.fixture
def biased_df() -> pd.DataFrame:
    rng = np.random.default_rng(0)
    n = 2000
    gender = rng.choice(["M", "F"], size=n, p=[0.55, 0.45])
    # Biased target: males get positive outcome 60% of the time, females 30%.
    y = np.where(gender == "M", rng.random(n) < 0.6, rng.random(n) < 0.3).astype(int)
    return pd.DataFrame({"gender": gender, "approved": y})


def test_disparate_impact_flags_bias(biased_df):
    spec = ProtectedAttributeSpec(
        column="gender", kind="gender", privileged_values=["M"], unprivileged_values=["F"]
    )
    m = compute_core_metrics(biased_df, "approved", 1, spec)
    assert m.disparate_impact < 0.8, "expected 80% rule violation"
    assert m.statistical_parity_difference < -0.2
    assert m.base_rate_privileged > m.base_rate_unprivileged


def test_fair_dataset_passes(biased_df):
    rng = np.random.default_rng(1)
    n = 2000
    gender = rng.choice(["M", "F"], size=n)
    y = (rng.random(n) < 0.5).astype(int)
    df = pd.DataFrame({"gender": gender, "approved": y})
    spec = ProtectedAttributeSpec(
        column="gender", kind="gender", privileged_values=["M"], unprivileged_values=["F"]
    )
    m = compute_core_metrics(df, "approved", 1, spec)
    assert 0.85 < m.disparate_impact < 1.15


def test_empty_group_raises():
    df = pd.DataFrame({"gender": ["M"] * 10, "approved": [1] * 10})
    spec = ProtectedAttributeSpec(
        column="gender", kind="gender", privileged_values=["M"], unprivileged_values=["F"]
    )
    with pytest.raises(ValueError):
        compute_core_metrics(df, "approved", 1, spec)
