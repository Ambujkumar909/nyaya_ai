import numpy as np
import pandas as pd

from app.metrics.proxy import scan_proxies


def test_scan_proxies_flags_correlated_feature():
    rng = np.random.default_rng(3)
    n = 2000
    caste = rng.choice(["General", "SC", "OBC"], size=n)
    # 'area_code' encodes caste with high fidelity
    area = np.where(caste == "SC", "A1", np.where(caste == "OBC", "A2", "A3"))
    noise = rng.choice(["X", "Y"], size=n)
    df = pd.DataFrame({"caste": caste, "area_code": area, "noise": noise})
    out = scan_proxies(df, protected_columns=["caste"], candidate_columns=["area_code", "noise"])
    assert any(r.column == "area_code" for r in out)
    assert all(r.column != "noise" for r in out)
