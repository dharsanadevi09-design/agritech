"""
AgriSense AI - Tamil Nadu Multi-Crop FastAPI ML Backend
Serves real historical Agmarknet/CEDA models across vegetables, fruits, flowers & 36+ TN districts.
"""
from __future__ import annotations

import json
from datetime import datetime, timedelta
from pathlib import Path

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="AgriSense AI - Tamil Nadu Multi-Crop ML API",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE = Path(__file__).resolve().parent
DATA_DIR = BASE / "data" / "processed"
MODELS_DIR = BASE / "models"

REGISTRY: dict = json.loads((MODELS_DIR / "registry.json").read_text(encoding="utf-8"))

# 1. Existing Tenkasi Green Chilli Linear Regression model (Jan-Nov 2025, 282 rows)
TENKASI_SAVED = joblib.load(MODELS_DIR / "green_chilli_tenkasi_model.pkl")
TENKASI_MODEL = TENKASI_SAVED["model"]
TENKASI_FEATURES = TENKASI_SAVED["features"]
TENKASI_METRICS = TENKASI_SAVED["metrics"]

_tdf = pd.read_csv(
    DATA_DIR / "green_chilli_tenkasi.csv",
    usecols=["Commodity", "Market", "Arrival_Date", "Modal_Price"],
)
_tdf = _tdf[
    (_tdf["Commodity"] == "Green Chilli")
    & (_tdf["Market"].str.strip() == "Tenkasi (Uzhavar Sandhai )".strip())
].copy()
_tdf["Arrival_Date"] = pd.to_datetime(_tdf["Arrival_Date"])
_tdf["Modal_Price"] = pd.to_numeric(_tdf["Modal_Price"], errors="coerce")
_tdf = _tdf.dropna(subset=["Arrival_Date", "Modal_Price"])
TENKASI_DAILY = _tdf.groupby("Arrival_Date")["Modal_Price"].median().sort_index()

# 2. CEDA 2020-2023 Ridge time-series models (all pairs with >= 40 real daily rows)
TS_MODELS: dict[str, dict] = joblib.load(MODELS_DIR / "crop_ts_models.joblib")
TS_LOOKUP: dict[tuple[str, str], str] = {
    (v["crop"].lower(), v["district"].lower()): k for k, v in TS_MODELS.items()
}

# 3. 2025-08-25 Agmarknet Uzhavar Sandhai snapshot (1,396 real pairs, 53 app crops, 36 districts)
_sdf = pd.read_csv(DATA_DIR / "tn_uzhavarsandhai_2025.csv")
SNAP_MAP: dict[tuple[str, str], dict] = {}
for _, r in _sdf.iterrows():
    SNAP_MAP[(str(r["Crop"]).strip().lower(), str(r["District"]).strip().lower())] = {
        "crop": str(r["Crop"]).strip(),
        "district": str(r["District"]).strip(),
        "market": str(r["Market"]).strip(),
        "date": str(r["Arrival_Date"]).strip(),
        "min_price": float(r["Min_Price"]),
        "max_price": float(r["Max_Price"]),
        "modal_price": float(r["Modal_Price"]),
    }

STATE_SNAP_MAP: dict[str, dict] = {}
for crop_name, grp in _sdf.groupby("Crop"):
    STATE_SNAP_MAP[str(crop_name).strip().lower()] = {
        "crop": str(crop_name).strip(),
        "date": str(grp["Arrival_Date"].iloc[0]),
        "min_price": round(float(grp["Min_Price"].min()), 2),
        "max_price": round(float(grp["Max_Price"].max()), 2),
        "modal_price": round(float(grp["Modal_Price"].median()), 2),
        "district_count": int(grp["District"].nunique()),
    }


def _predict_from_tail(model, features: list[str], tail_dates: list[str], tail_prices: list[float]) -> tuple[str, float]:
    last_dt = datetime.strptime(tail_dates[-1], "%Y-%m-%d")
    next_dt = last_dt + timedelta(days=1)
    p = tail_prices
    row = {
        "lag_1": p[-1],
        "lag_2": p[-2],
        "lag_3": p[-3],
        "lag_7": p[-7],
        "rolling_mean_3": sum(p[-3:]) / 3.0,
        "rolling_mean_7": sum(p[-7:]) / 7.0,
        "rolling_mean_14": sum(p[-14:]) / 14.0,
        "month": next_dt.month,
        "day_of_week": next_dt.weekday(),
    }
    X = pd.DataFrame([row])[features]
    pred = float(model.predict(X)[0])
    # Guard against unrealistic negative values on sparse volatile commodities
    pred = max(50.0, pred)
    return next_dt.strftime("%Y-%m-%d"), round(pred, 2)


@app.get("/")
def home():
    return {
        "message": "AgriSense AI Tamil Nadu Multi-Crop ML Backend is running",
        "status": "healthy",
        "version": "2.0.0",
    }


@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "model_loaded": TENKASI_MODEL is not None and len(TS_MODELS) > 0,
        "dataset_loaded": not TENKASI_DAILY.empty and len(SNAP_MAP) > 0,
        "time_series_models": len(TS_MODELS) + 1,
        "snapshot_2025_pairs": len(SNAP_MAP),
        "crops_count": len(REGISTRY["all_crops"]),
        "districts_count": len(REGISTRY["all_districts"]),
    }


@app.get("/api/supported-options")
def supported_options():
    return {
        "crops": REGISTRY["all_crops"],
        "markets": REGISTRY["all_districts"],
        "time_series_crops": REGISTRY["time_series_crops"],
        "time_series_districts": REGISTRY["time_series_districts"],
        "time_series_pairs_count": REGISTRY["time_series_models_count"],
        "snapshot_pairs_count": REGISTRY["snapshot_2025_pairs_count"],
        "algorithm": "Linear Regression (Tenkasi Chilli) + Ridge Time-Series (CEDA) + Agmarknet 2025",
        "dataset": "Tamil Nadu CEDA (2020-2023) + Agmarknet Uzhavar Sandhai (2025)",
        "sources": REGISTRY["sources"],
    }


@app.get("/api/model-metrics")
def model_metrics(
    crop: str | None = Query(default=None),
    market: str | None = Query(default=None),
):
    if crop and market:
        c_low = crop.strip().lower()
        m_low = market.strip().lower()
        if c_low == "green chilli" and m_low == "tenkasi":
            return {
                "crop": "Green Chilli",
                "market": "Tenkasi",
                "algorithm": "Linear Regression",
                "metrics": TENKASI_METRICS,
                "note": "Real 2025 Tenkasi Uzhavar Sandhai model (282 days).",
            }
        ts_key = TS_LOOKUP.get((c_low, m_low))
        if ts_key:
            entry = TS_MODELS[ts_key]
            return {
                "crop": entry["crop"],
                "market": entry["district"],
                "algorithm": "Ridge Time-Series",
                "n_days": entry["n_days"],
                "metrics": entry["metrics"],
                "note": "Chronological 80/20 evaluation on CEDA Agrimarket (2020-2023).",
            }

    return {
        "crop": "All Supported TN Crops",
        "market": "Tamil Nadu (36 Districts)",
        "algorithm": "Linear Regression + Ridge Time-Series",
        "metrics": {
            "avg_mae": REGISTRY["avg_ceda_mae_qtl"],
            "avg_r2": REGISTRY["avg_ceda_r2"],
            "ts_models": REGISTRY["time_series_models_count"],
            "snapshot_pairs": REGISTRY["snapshot_2025_pairs_count"],
        },
        "tenkasi_chilli_metrics": TENKASI_METRICS,
        "note": "Metrics in INR/quintal from chronological holdout evaluation on real government data.",
    }


@app.get("/api/history")
def price_history(
    crop: str = "Green Chilli",
    market: str = "Tenkasi",
    limit: int = Query(default=14, ge=1, le=30),
):
    c_low = crop.strip().lower()
    m_low = market.strip().lower()

    if c_low == "green chilli" and m_low == "tenkasi":
        sub = TENKASI_DAILY.iloc[-limit:]
        return {
            "crop": "Green Chilli",
            "market": "Tenkasi",
            "source": "tenkasi_chilli_csv_2025",
            "points": [
                {"date": str(d.date()), "modal_price": round(float(v), 2)}
                for d, v in sub.items()
            ],
        }

    ts_key = TS_LOOKUP.get((c_low, m_low))
    if ts_key:
        entry = TS_MODELS[ts_key]
        dates = entry["tail_dates"][-limit:]
        prices = entry["tail_prices"][-limit:]
        return {
            "crop": entry["crop"],
            "market": entry["district"],
            "source": "ceda_historical_2020_2023",
            "points": [{"date": d, "modal_price": p} for d, p in zip(dates, prices)],
        }

    snap = SNAP_MAP.get((c_low, m_low))
    if snap:
        return {
            "crop": snap["crop"],
            "market": snap["district"],
            "source": "agmarknet_snapshot_2025",
            "points": [{"date": snap["date"], "modal_price": snap["modal_price"]}],
        }

    raise HTTPException(
        status_code=404,
        detail=f"No historical record available for {crop} in {market}.",
    )


@app.get("/api/price-prediction")
def price_prediction(
    crop: str = "Green Chilli",
    market: str = "Tenkasi",
):
    c_low = crop.strip().lower()
    m_low = market.strip().lower()

    # 1. Existing Tenkasi Green Chilli Linear Regression model
    if c_low == "green chilli" and m_low == "tenkasi":
        tail_dates = [str(d.date()) for d in TENKASI_DAILY.index[-14:]]
        tail_prices = [float(v) for v in TENKASI_DAILY.values[-14:]]
        next_date, pred = _predict_from_tail(TENKASI_MODEL, TENKASI_FEATURES, tail_dates, tail_prices)
        return {
            "crop": "Green Chilli",
            "market": "Tenkasi",
            "prediction_date": next_date,
            "last_recorded_date": tail_dates[-1],
            "last_recorded_price": round(tail_prices[-1], 2),
            "predicted_price": pred,
            "min_price": round(float(TENKASI_DAILY.min()), 2),
            "max_price": round(float(TENKASI_DAILY.max()), 2),
            "algorithm": "Linear Regression",
            "dataset": "Tamil Nadu Historical 2025 (282 days)",
            "data_source": "tenkasi_chilli_ml",
            "history": [
                {"date": d, "modal_price": round(p, 2)}
                for d, p in zip(tail_dates[-7:], tail_prices[-7:])
            ],
            "note": "Real historical-data ML prediction (Jan-Nov 2025). Not a guaranteed live mandi price.",
        }

    # 2. CEDA 2020-2023 trained Ridge time-series model
    ts_key = TS_LOOKUP.get((c_low, m_low))
    if ts_key:
        entry = TS_MODELS[ts_key]
        next_date, pred = _predict_from_tail(
            entry["model"], entry["features"], entry["tail_dates"], entry["tail_prices"]
        )
        snap = SNAP_MAP.get((c_low, m_low))
        return {
            "crop": entry["crop"],
            "market": entry["district"],
            "prediction_date": next_date,
            "last_recorded_date": entry["tail_dates"][-1],
            "last_recorded_price": entry["tail_prices"][-1],
            "predicted_price": pred,
            "min_price": entry["min_price"],
            "max_price": entry["max_price"],
            "snapshot_2025_price": snap["modal_price"] if snap else None,
            "algorithm": "Ridge Time-Series",
            "dataset": f"CEDA Agrimarket Tamil Nadu (2020-2023, {entry['n_days']} days)",
            "data_source": "ceda_ts_ml",
            "history": [
                {"date": d, "modal_price": p}
                for d, p in zip(entry["tail_dates"][-7:], entry["tail_prices"][-7:])
            ],
            "note": (
                f"Trained on {entry['n_days']} real CEDA historical days (2020-2023). "
                + (f"2025-08-25 Uzhavar Sandhai rate: Rs {snap['modal_price']}/qtl." if snap else "Not a live mandi rate.")
            ),
        }

    # 3. Exact real 2025-08-25 Agmarknet Uzhavar Sandhai district-crop record
    snap = SNAP_MAP.get((c_low, m_low))
    if snap:
        return {
            "crop": snap["crop"],
            "market": snap["district"],
            "prediction_date": snap["date"],
            "last_recorded_date": snap["date"],
            "last_recorded_price": snap["modal_price"],
            "predicted_price": snap["modal_price"],
            "min_price": snap["min_price"],
            "max_price": snap["max_price"],
            "algorithm": "Agmarknet Recorded Rate (2025)",
            "dataset": f"Tamil Nadu Uzhavar Sandhai ({snap['market']})",
            "data_source": "agmarknet_snapshot_2025",
            "history": [{"date": snap["date"], "modal_price": snap["modal_price"]}],
            "note": f"Real recorded Agmarknet rate from {snap['market']} on {snap['date']}. Single-day snapshot (no multi-day ML yet).",
        }

    # 4. State-level median from real 2025-08-25 Uzhavar Sandhai snapshot
    state_snap = STATE_SNAP_MAP.get(c_low)
    if state_snap:
        return {
            "crop": state_snap["crop"],
            "market": f"{market} (TN Median)",
            "prediction_date": state_snap["date"],
            "last_recorded_date": state_snap["date"],
            "last_recorded_price": state_snap["modal_price"],
            "predicted_price": state_snap["modal_price"],
            "min_price": state_snap["min_price"],
            "max_price": state_snap["max_price"],
            "algorithm": "TN State Median (2025 Snapshot)",
            "dataset": f"Agmarknet TN ({state_snap['district_count']} districts recorded)",
            "data_source": "state_snapshot_2025",
            "history": [{"date": state_snap["date"], "modal_price": state_snap["modal_price"]}],
            "note": f"No exact record for {market}; showing real TN median across {state_snap['district_count']} districts on {state_snap['date']}.",
        }

    raise HTTPException(
        status_code=404,
        detail=f"{crop} in {market} is not present in the bundled real open datasets yet.",
    )
