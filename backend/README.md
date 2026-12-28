# AgriSense AI — Tamil Nadu Multi-Crop FastAPI ML Backend

Built directly from **3 real, public government/open datasets** (zero synthetic data):

1. **Tenkasi Green Chilli (2025):** `afrin-511/-agrisense-ai-backend` (`green_chilli_tenkasi.csv`, 282 days, Jan–Nov 2025)
2. **CEDA Agrimarket / Agmarknet Tamil Nadu (2020–2023):** `46,239` daily median rows across major Tamil Nadu APMC markets
3. **Agmarknet Uzhavar Sandhai Tamil Nadu (2025-08-25):** `1,396` district–crop pairs (`53` app crops across `36` Tamil Nadu districts)

## Endpoints

- `GET /` — Service greeting
- `GET /api/health` — Model & dataset counts
- `GET /api/supported-options` — Auto-discovered crops, districts & counts
- `GET /api/model-metrics?crop=...&market=...` — Chronological holdout metrics (MAE / RMSE / R²)
- `GET /api/price-prediction?crop=...&market=...` — ML forecast (Tenkasi Chilli / CEDA Ridge time-series) or real 2025 Agmarknet snapshot / TN median
- `GET /api/history?crop=...&market=...&limit=14` — Real historical series

## Run Locally

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate      # Windows
pip install -r requirements.txt
uvicorn ml.api:app --host 0.0.0.0 --port 8000 --reload
```

## Deploy on Render

1. Connect `https://github.com/dharsanadevi09-design/agritech` on [render.com](https://render.com)
2. Set **Root Directory:** `backend`
3. **Build Command:** `pip install -r requirements.txt`
4. **Start Command:** `uvicorn ml.api:app --host 0.0.0.0 --port $PORT`
5. Paste the generated Render URL into Vercel Environment Variables as `ML_BACKEND_URL`.
