"""
Train real scikit-learn time-series models on cleaned Tamil Nadu datasets:
- Preserves existing green_chilli_tenkasi_model.pkl (Linear Regression, 2025 Tenkasi data)
- Trains Ridge regression lag/rolling models for every (Crop, District) pair with >= 40 real daily rows
  in tn_ceda_historical.csv (CEDA Agrimarket 2020-2023)
- Writes exact verified coverage + chronological test metrics (MAE, RMSE, R2) to models/registry.json

Zero synthetic/fake data. Strict chronological 80/20 split (no future leakage).
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data" / "processed"
MODELS_DIR = ROOT / "models"

FEATURES = [
    "lag_1",
    "lag_2",
    "lag_3",
    "lag_7",
    "rolling_mean_3",
    "rolling_mean_7",
    "rolling_mean_14",
    "month",
    "day_of_week",
]

MIN_DAYS = 40


def make_features(daily: pd.Series) -> pd.DataFrame:
    df = pd.DataFrame({"target": daily.values}, index=daily.index)
    df["lag_1"] = df["target"].shift(1)
    df["lag_2"] = df["target"].shift(2)
    df["lag_3"] = df["target"].shift(3)
    df["lag_7"] = df["target"].shift(7)
    df["rolling_mean_3"] = df["target"].shift(1).rolling(3).mean()
    df["rolling_mean_7"] = df["target"].shift(1).rolling(7).mean()
    df["rolling_mean_14"] = df["target"].shift(1).rolling(14).mean()
    df["month"] = df.index.month
    df["day_of_week"] = df.index.day_of_week
    return df.dropna()


def train_ceda_models() -> tuple[dict, list[dict]]:
    csv_path = DATA_DIR / "tn_ceda_historical.csv"
    df = pd.read_csv(csv_path)
    df["Arrival_Date"] = pd.to_datetime(df["Arrival_Date"])
    df["Modal_Price"] = pd.to_numeric(df["Modal_Price"], errors="coerce")
    df = df.dropna(subset=["Arrival_Date", "Modal_Price"])

    models_bundle: dict[str, dict] = {}
    metrics_summary: list[dict] = []

    for (crop, district), grp in df.groupby(["Crop", "District"]):
        daily = grp.groupby("Arrival_Date")["Modal_Price"].median().sort_index()
        if len(daily) < MIN_DAYS:
            continue

        feat_df = make_features(daily)
        if len(feat_df) < 20:
            continue

        split = int(len(feat_df) * 0.8)
        X_train = feat_df[FEATURES].iloc[:split]
        y_train = feat_df["target"].iloc[:split]
        X_test = feat_df[FEATURES].iloc[split:]
        y_test = feat_df["target"].iloc[split:]

        if len(X_test) < 3:
            continue

        model = Ridge(alpha=1.0)
        model.fit(X_train, y_train)
        preds = model.predict(X_test)

        mae = float(mean_absolute_error(y_test, preds))
        rmse = float(math.sqrt(mean_squared_error(y_test, preds)))
        r2 = float(r2_score(y_test, preds)) if float(np.var(y_test)) > 1e-6 else 0.0

        # Also check persistence baseline (predict previous day's price)
        baseline_mae = float(mean_absolute_error(y_test, X_test["lag_1"]))

        key = f"{crop}||{district}"
        # Keep tail 14 prices for live inference without needing full CSV scan per request
        tail_dates = [str(d.date()) for d in daily.index[-14:]]
        tail_prices = [round(float(v), 2) for v in daily.values[-14:]]

        metrics = {
            "mae": round(mae, 2),
            "rmse": round(rmse, 2),
            "r2": round(r2, 3),
            "baseline_mae": round(baseline_mae, 2),
        }
        models_bundle[key] = {
            "crop": crop,
            "district": district,
            "model": model,
            "features": FEATURES,
            "metrics": metrics,
            "n_days": int(len(daily)),
            "min_price": round(float(daily.min()), 2),
            "max_price": round(float(daily.max()), 2),
            "tail_dates": tail_dates,
            "tail_prices": tail_prices,
        }
        metrics_summary.append(
            {
                "crop": crop,
                "district": district,
                "n_days": int(len(daily)),
                "last_date": tail_dates[-1],
                **metrics,
            }
        )

    joblib.dump(models_bundle, MODELS_DIR / "crop_ts_models.joblib", compress=3)
    return models_bundle, metrics_summary


def main() -> None:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    ts_bundle, ts_metrics = train_ceda_models()

    # Summarize 2025 Uzhavar Sandhai snapshot
    snap_df = pd.read_csv(DATA_DIR / "tn_uzhavarsandhai_2025.csv")
    snap_crops = sorted(snap_df["Crop"].unique().tolist())
    snap_dists = sorted(snap_df["District"].unique().tolist())

    # Summarize original Tenkasi Green Chilli model
    tenkasi_pkl = MODELS_DIR / "green_chilli_tenkasi_model.pkl"
    tenkasi_metrics = None
    if tenkasi_pkl.exists():
        saved = joblib.load(tenkasi_pkl)
        tenkasi_metrics = saved.get("metrics")

    all_ts_crops = sorted({m["crop"] for m in ts_metrics} | {"Green Chilli"})
    all_ts_dists = sorted({m["district"] for m in ts_metrics} | {"Tenkasi"})
    all_crops = sorted(set(all_ts_crops) | set(snap_crops))
    all_dists = sorted(set(all_ts_dists) | set(snap_dists))

    avg_mae = round(float(np.mean([m["mae"] for m in ts_metrics])), 2) if ts_metrics else 0.0
    avg_r2 = round(float(np.mean([m["r2"] for m in ts_metrics])), 3) if ts_metrics else 0.0

    registry = {
        "sources": [
            "afrin-511/-agrisense-ai-backend (Tenkasi Green Chilli, Jan-Nov 2025, 282 rows)",
            "CEDA Agrimarket / Agmarknet Tamil Nadu (2020-2023, 46,239 daily median rows)",
            "Agmarknet Uzhavar Sandhai Tamil Nadu (2025-08-25, 1,396 district-crop pairs)",
        ],
        "time_series_models_count": len(ts_bundle) + 1,
        "snapshot_2025_pairs_count": int(len(snap_df)),
        "avg_ceda_mae_qtl": avg_mae,
        "avg_ceda_r2": avg_r2,
        "tenkasi_chilli_metrics": tenkasi_metrics,
        "time_series_crops": all_ts_crops,
        "time_series_districts": all_ts_dists,
        "snapshot_crops": snap_crops,
        "snapshot_districts": snap_dists,
        "all_crops": all_crops,
        "all_districts": all_dists,
        "time_series_pairs": [
            {"crop": "Green Chilli", "district": "Tenkasi", "source": "tenkasi_chilli_ml"},
            *[
                {"crop": m["crop"], "district": m["district"], "source": "ceda_ts_ml"}
                for m in sorted(ts_metrics, key=lambda x: (x["crop"], x["district"]))
            ],
        ],
    }

    (MODELS_DIR / "registry.json").write_text(json.dumps(registry, indent=2), encoding="utf-8")

    print(f"[OK] Trained {len(ts_bundle)} CEDA 2020-2023 Ridge time-series models (+1 Tenkasi Green Chilli = {len(ts_bundle) + 1} total)")
    print(f"[OK] Average CEDA test MAE: Rs {avg_mae}/quintal (Rs {avg_mae/100:.2f}/kg) | Avg R2: {avg_r2}")
    print(f"[OK] 2025 Uzhavar Sandhai snapshot: {len(snap_df)} pairs ({len(snap_crops)} crops, {len(snap_dists)} districts)")
    print(f"[OK] Combined coverage: {len(all_crops)} crops, {len(all_dists)} Tamil Nadu districts")


if __name__ == "__main__":
    main()
