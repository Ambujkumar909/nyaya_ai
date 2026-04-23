import numpy as np
import pandas as pd
import pytest

from app.metrics.indian import (
    intersectional_disparity,
    language_conditional_disparity,
    pincode_proxy_scan,
)


def test_intersectional_surfaces_worst_cell():
    rng = np.random.default_rng(42)
    n = 4000
    gender = rng.choice(["M", "F"], size=n)
    caste = rng.choice(["General", "OBC", "SC", "ST"], size=n, p=[0.3, 0.4, 0.2, 0.1])
    # Dalit women (F + SC) get worst outcomes
    prob = np.where((gender == "F") & (caste == "SC"), 0.1, 0.5)
    y = (rng.random(n) < prob).astype(int)
    df = pd.DataFrame({"gender": gender, "caste": caste, "approved": y})

    res = intersectional_disparity(df, "approved", 1, ["gender", "caste"])
    worst = res.cells[0]
    assert worst.groups["gender"] == "F" and worst.groups["caste"] == "SC"
    assert worst.disparate_impact_vs_reference < 0.5


def test_pincode_proxy_detects_caste_leakage():
    rng = np.random.default_rng(7)
    n = 3000
    # Caste clusters by pincode zone — a proxy leak.
    caste = rng.choice(["General", "SC", "ST", "OBC"], size=n)
    pin_prefix = np.where(caste == "SC", "411", np.where(caste == "ST", "785", "110"))
    pin = pin_prefix + rng.integers(100, 999, size=n).astype(str)
    df = pd.DataFrame({"pincode": pin, "caste": caste})
    res = pincode_proxy_scan(df, "pincode", ["caste"])
    assert len(res) == 1
    assert res[0].normalized_mi > 0.4


def test_language_conditional_disparity():
    rng = np.random.default_rng(11)
    n = 3000
    lang = rng.choice(["hi", "ta", "bn"], size=n)
    gender = rng.choice(["M", "F"], size=n)
    # Tamil subgroup has worse gender disparity than others
    prob = np.where(
        (lang == "ta") & (gender == "F"), 0.2,
        np.where(gender == "F", 0.4, 0.5)
    )
    y = (rng.random(n) < prob).astype(int)
    df = pd.DataFrame({"language": lang, "gender": gender, "approved": y})
    out = language_conditional_disparity(df, "approved", 1, "language", "gender", ["M"], ["F"])
    by_lang = {d.language: d.disparate_impact for d in out}
    assert by_lang["ta"] < by_lang["hi"]
