"""
Generate src/data/priceStats.json directly from real CSV files in backend/ml/data/processed/.
No server required at runtime.

For each (cropId, districtId) pair (and crop-wide fallback pool):
- Exact 10th, 50th, 90th percentile % price changes after 3 days (2..4d window) & 7 days (6..8d window)
- Real time-based chronological 80/20 test comparing Ridge ML vs naive "same as today" persistence
  for BOTH 3-day and 7-day horizons (ML is flagged usable ONLY when MAE < naive MAE)
- Real recent price history (up to last 7 actual dates — never invented)
- Real demand/price trend (rising / steady / falling) only when >= 20 real daily rows exist
- Real 2025-08-25 district modal rates (used for real cross-district market comparisons, NO 1.32x!)
- Honest arrivalsAvailable=False (none of these CSVs contain market arrival tonnage)
"""
from __future__ import annotations

import json
import math
from collections import defaultdict
from datetime import timedelta
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data" / "processed"
OUT_PATH = ROOT.parents[1] / "src" / "data" / "priceStats.json"

# Exact mapping from CSV Crop name -> frontend CropId (src/types.ts)
CROP_TO_ID = {
    "Apple": "apple",
    "Banana": "banana",
    "Mango": "mango",
    "Orange": "orange",
    "Grapes": "grapes",
    "Papaya": "papaya",
    "Guava": "guava",
    "Pomegranate": "pomegranate",
    "Watermelon": "watermelon",
    "Muskmelon": "muskmelon",
    "Pineapple": "pineapple",
    "Sapota": "sapota",
    "Lemon": "lemon",
    "Sweet Lime": "sweet_lime",
    "Jackfruit": "jackfruit",
    "Custard Apple": "custard_apple",
    "Amla": "amla",
    "Dragon Fruit": "dragon_fruit",
    "Fig": "fig",
    "Pear": "pear",
    "Tomato": "tomato",
    "Onion": "onion",
    "Small Onion": "small_onion",
    "Potato": "potato",
    "Brinjal": "brinjal",
    "Drumstick": "drumstick",
    "Lady's Finger": "okra",
    "Green Chilli": "chilli",
    "Carrot": "carrot",
    "Beetroot": "beetroot",
    "Cabbage": "cabbage",
    "Cauliflower": "cauliflower",
    "Beans": "beans",
    "Broad Beans": "broad_beans",
    "Cluster Beans": "cluster_beans",
    "Bottle Gourd": "bottle_gourd",
    "Bitter Gourd": "bitter_gourd",
    "Snake Gourd": "snake_gourd",
    "Ridge Gourd": "ridge_gourd",
    "Ash Gourd": "ash_gourd",
    "Pumpkin": "pumpkin",
    "Cucumber": "cucumber",
    "Radish": "radish",
    "Sweet Potato": "sweet_potato",
    "Tapioca": "tapioca",
    "Raw Banana": "raw_banana",
    "Yam": "yam",
    "Garlic": "garlic",
    "Ginger": "ginger",
    "Coconut": "coconut",
    "Jasmine": "jasmine",
    "Rose": "rose",
    "Marigold": "marigold",
    "Chrysanthemum": "chrysanthemum",
    "Tuberose": "tuberose",
    "Kanakambaram": "crossandra",
    "Lotus": "lotus",
    "Hibiscus": "hibiscus",
    "Mullai": "mullai",
    "Nerium": "nerium",
    "Globe Amaranth": "globe_amaranth",
    "Sunflower": "sunflower",
    "Lily": "lily",
    "Daffodil": "daffodil",
}


def district_to_id(name: str) -> str:
    return name.strip().lower().replace(" ", "_")


def compute_horizon_changes(daily: pd.Series, target_days: int, tol: int = 1) -> list[float]:
    """Compute real % price changes (p(t+h) - p(t)) / p(t) across actual recorded dates."""
    if len(daily) < 5:
        return []
    dates = daily.index.to_pydatetime()
    vals = daily.values.astype(float)
    date_map = {d.date(): v for d, v in zip(dates, vals) if v > 0}
    changes: list[float] = []
    for d, v0 in zip(dates, vals):
        if v0 <= 0:
            continue
        d0 = d.date()
        # Pick exact horizon first, else nearest within tolerance
        offsets = [target_days] + [target_days + off for off in (-tol, tol) if tol > 0]
        v1 = None
        for off in offsets:
            cand = d0 + timedelta(days=off)
            if cand in date_map:
                v1 = date_map[cand]
                break
        if v1 is not None and v1 > 0:
            pct = (v1 - v0) / v0
            # Filter extreme data-entry typos (> +/- 300%) while preserving real volatility
            if -0.9 <= pct <= 3.0:
                changes.append(pct)
    return changes


def pct_summary(changes: list[float]) -> dict | None:
    if len(changes) < 5:
        return None
    arr = np.array(changes, dtype=float)
    return {
        "p10": round(float(np.percentile(arr, 10)), 4),
        "p50": round(float(np.percentile(arr, 50)), 4),
        "p90": round(float(np.percentile(arr, 90)), 4),
        "n": int(len(arr)),
    }


def eval_ridge_vs_persistence(daily: pd.Series, horizon: int) -> dict | None:
    """
    Time-based 80/20 test comparing Ridge forecast for t+horizon
    against naive persistence ("price at t+horizon == price at t").
    Returns beatsBaseline=True ONLY when Ridge MAE is strictly lower.
    """
    if len(daily) < 45:
        return None
    df = pd.DataFrame({"price": daily.values.astype(float)}, index=daily.index)
    df["lag_1"] = df["price"].shift(1)
    df["lag_3"] = df["price"].shift(3)
    df["lag_7"] = df["price"].shift(7)
    df["rm_7"] = df["price"].rolling(7).mean()
    df["month"] = df.index.month
    df["dow"] = df.index.day_of_week
    df["target"] = df["price"].shift(-horizon)
    df = df.dropna()
    if len(df) < 30:
        return None

    feats = ["price", "lag_1", "lag_3", "lag_7", "rm_7", "month", "dow"]
    split = int(len(df) * 0.8)
    X_train, y_train = df[feats].iloc[:split], df["target"].iloc[:split]
    X_test, y_test = df[feats].iloc[split:], df["target"].iloc[split:]
    if len(X_test) < 6:
        return None

    model = Ridge(alpha=1.0)
    model.fit(X_train, y_train)
    preds = np.maximum(50.0, model.predict(X_test))

    ml_mae = float(mean_absolute_error(y_test, preds))
    naive_mae = float(mean_absolute_error(y_test, X_test["price"]))
    beats = ml_mae < naive_mae

    # Latest prediction on last known row (only used if beats == True)
    latest_row = pd.DataFrame({
        "price": [float(daily.iloc[-1])],
        "lag_1": [float(daily.iloc[-2])],
        "lag_3": [float(daily.iloc[-4])],
        "lag_7": [float(daily.iloc[-8])],
        "rm_7": [float(daily.iloc[-7:].mean())],
        "month": [int(daily.index[-1].month)],
        "dow": [int(daily.index[-1].day_of_week)],
    })[feats]
    pred_price = max(50.0, float(model.predict(latest_row)[0]))
    pred_change_pct = (pred_price - float(daily.iloc[-1])) / float(daily.iloc[-1])

    return {
        "mlMaeQtl": round(ml_mae, 2),
        "naiveMaeQtl": round(naive_mae, 2),
        "beatsBaseline": bool(beats),
        "predChangePct": round(float(pred_change_pct), 4),
        "testRows": int(len(X_test)),
    }


def compute_trend(daily: pd.Series) -> str:
    """Rising / steady / falling ONLY when >= 20 real daily rows exist."""
    if len(daily) < 20:
        return "unknown"
    recent = float(daily.iloc[-7:].mean())
    prior = float(daily.iloc[-21:-7].mean()) if len(daily) >= 21 else float(daily.iloc[:-7].mean())
    if prior <= 0:
        return "unknown"
    chg = (recent - prior) / prior
    if chg >= 0.04:
        return "rising"
    if chg <= -0.04:
        return "falling"
    return "steady"


def load_combined_series() -> dict[tuple[str, str], tuple[pd.Series, str]]:
    """Return {(cropId, districtId): (daily_series_INR_per_qtl, source_label)}."""
    out: dict[tuple[str, str], tuple[pd.Series, str]] = {}

    # 1. CEDA 2020-2023 historical CSV
    ceda_path = DATA_DIR / "tn_ceda_historical.csv"
    cdf = pd.read_csv(ceda_path)
    cdf["Arrival_Date"] = pd.to_datetime(cdf["Arrival_Date"])
    cdf["Modal_Price"] = pd.to_numeric(cdf["Modal_Price"], errors="coerce")
    cdf = cdf.dropna(subset=["Arrival_Date", "Modal_Price"])
    for (crop_name, dist_name), grp in cdf.groupby(["Crop", "District"]):
        cid = CROP_TO_ID.get(str(crop_name).strip())
        if not cid:
            continue
        did = district_to_id(str(dist_name))
        daily = grp.groupby("Arrival_Date")["Modal_Price"].median().sort_index()
        if len(daily) >= 5:
            out[(cid, did)] = (daily, "CEDA Agrimarket (2020-2023)")

    # 2. Tenkasi Green Chilli 2025 CSV (newer than CEDA, overrides chilli+tenkasi)
    t_path = DATA_DIR / "green_chilli_tenkasi.csv"
    tdf = pd.read_csv(t_path, usecols=["Commodity", "Market", "Arrival_Date", "Modal_Price"])
    tdf = tdf[
        (tdf["Commodity"] == "Green Chilli")
        & (tdf["Market"].str.strip() == "Tenkasi (Uzhavar Sandhai )".strip())
    ].copy()
    tdf["Arrival_Date"] = pd.to_datetime(tdf["Arrival_Date"])
    tdf["Modal_Price"] = pd.to_numeric(tdf["Modal_Price"], errors="coerce")
    tdf = tdf.dropna(subset=["Arrival_Date", "Modal_Price"])
    t_daily = tdf.groupby("Arrival_Date")["Modal_Price"].median().sort_index()
    out[("chilli", "tenkasi")] = (t_daily, "Agmarknet Tenkasi (2025)")

    return out


def main() -> None:
    series_map = load_combined_series()

    pair_stats: dict[str, dict] = {}
    crop_pool_3d: dict[str, list[float]] = defaultdict(list)
    crop_pool_7d: dict[str, list[float]] = defaultdict(list)
    crop_pool_source: dict[str, str] = {}
    crop_pool_date: dict[str, str] = {}

    ml_3d_wins = 0
    ml_7d_wins = 0
    ml_3d_total = 0
    ml_7d_total = 0

    for (cid, did), (daily, src) in sorted(series_map.items()):
        ch3 = compute_horizon_changes(daily, 3, tol=1)
        ch7 = compute_horizon_changes(daily, 7, tol=1)
        s3 = pct_summary(ch3)
        s7 = pct_summary(ch7)
        if ch3:
            crop_pool_3d[cid].extend(ch3)
        if ch7:
            crop_pool_7d[cid].extend(ch7)
        prev_dt = crop_pool_date.get(cid, "")
        last_dt = str(daily.index[-1].date())
        if last_dt >= prev_dt:
            crop_pool_date[cid] = last_dt
            crop_pool_source[cid] = src

        ml3 = eval_ridge_vs_persistence(daily, 3)
        ml7 = eval_ridge_vs_persistence(daily, 7)
        if ml3:
            ml_3d_total += 1
            if ml3["beatsBaseline"]:
                ml_3d_wins += 1
        if ml7:
            ml_7d_total += 1
            if ml7["beatsBaseline"]:
                ml_7d_wins += 1

        if s3 or s7:
            recent = [
                {"date": str(d.date()), "priceKg": round(float(v) / 100.0, 2)}
                for d, v in daily.iloc[-7:].items()
            ]
            pair_stats[f"{cid}__{did}"] = {
                "cropId": cid,
                "districtId": did,
                "source": src,
                "dataDate": last_dt,
                "nDays": int(len(daily)),
                "trend": compute_trend(daily),
                "d3": s3,
                "d7": s7,
                "ml3": ml3,
                "ml7": ml7,
                "recent": recent,
            }

    crop_pool: dict[str, dict] = {}
    for cid in sorted(set(crop_pool_3d.keys()) | set(crop_pool_7d.keys())):
        s3 = pct_summary(crop_pool_3d[cid])
        s7 = pct_summary(crop_pool_7d[cid])
        if s3 or s7:
            crop_pool[cid] = {
                "cropId": cid,
                "source": crop_pool_source[cid],
                "dataDate": crop_pool_date[cid],
                "d3": s3,
                "d7": s7,
            }

    # Load real 2025-08-25 Uzhavar Sandhai snapshot (INR/kg per crop+district)
    snap_df = pd.read_csv(DATA_DIR / "tn_uzhavarsandhai_2025.csv")
    snapshot_2025: dict[str, dict] = {}
    snap_date = str(snap_df["Arrival_Date"].iloc[0])
    for _, row in snap_df.iterrows():
        cid = CROP_TO_ID.get(str(row["Crop"]).strip())
        if not cid:
            continue
        did = district_to_id(str(row["District"]))
        modal_kg = round(float(row["Modal_Price"]) / 100.0, 2)
        if modal_kg <= 0:
            continue
        snapshot_2025[f"{cid}__{did}"] = {
            "priceKg": modal_kg,
            "minKg": round(float(row["Min_Price"]) / 100.0, 2),
            "maxKg": round(float(row["Max_Price"]) / 100.0, 2),
            "market": str(row["Market"]).strip(),
            "date": str(row["Arrival_Date"]).strip(),
        }

    # Check global spread across ALL real historical changes (honest fallback note if needed)
    all_ch3 = [v for vals in crop_pool_3d.values() for v in vals]
    all_ch7 = [v for vals in crop_pool_7d.values() for v in vals]

    output = {
        "generatedFrom": [
            "backend/ml/data/processed/green_chilli_tenkasi.csv",
            "backend/ml/data/processed/tn_ceda_historical.csv",
            "backend/ml/data/processed/tn_uzhavarsandhai_2025.csv",
        ],
        "arrivalsAvailable": False,
        "snapshot2025Date": snap_date,
        "summary": {
            "pairStatsCount": len(pair_stats),
            "cropPoolCount": len(crop_pool),
            "snapshotPairsCount": len(snapshot_2025),
            "ml3Tested": ml_3d_total,
            "ml3BeatsBaseline": ml_3d_wins,
            "ml7Tested": ml_7d_total,
            "ml7BeatsBaseline": ml_7d_wins,
        },
        "globalFallback": {
            "d3": pct_summary(all_ch3),
            "d7": pct_summary(all_ch7),
        },
        "pairs": pair_stats,
        "cropPool": crop_pool,
        "snapshot2025": snapshot_2025,
    }

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(output, separators=(",", ":")), encoding="utf-8")
    print(f"[OK] Wrote {OUT_PATH} ({OUT_PATH.stat().st_size:,} bytes)")
    print(f"     pairStats={len(pair_stats)} | cropPool={len(crop_pool)} | snapshot2025={len(snapshot_2025)}")
    print(f"     ML 3d beats baseline: {ml_3d_wins}/{ml_3d_total} | ML 7d beats baseline: {ml_7d_wins}/{ml_7d_total}")
    print(f"     Global 3d: {output['globalFallback']['d3']}")
    print(f"     Global 7d: {output['globalFallback']['d7']}")
    if "chilli__tenkasi" in pair_stats:
        p = pair_stats["chilli__tenkasi"]
        print(f"     Tenkasi Chilli: d3={p['d3']} | d7={p['d7']} | ml3={p['ml3']} | ml7={p['ml7']} | trend={p['trend']}")


if __name__ == "__main__":
    main()
