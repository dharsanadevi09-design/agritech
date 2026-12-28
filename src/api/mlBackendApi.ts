export interface MlPredictionPayload {
  crop: string;
  market: string;
  prediction_date: string;
  last_recorded_date: string;
  last_recorded_price: number; // INR / quintal
  predicted_price: number; // INR / quintal
  algorithm: string;
  dataset: string;
  note: string;
}

export interface MlBackendResult {
  connected: boolean;
  source: 'live_ml_backend' | 'dataset_snapshot' | 'unsupported_or_error';
  prediction?: MlPredictionPayload;
  predictedPriceKg?: number;
  lastRecordedPriceKg?: number;
  metrics?: Record<string, number> | null;
  reason?: string;
  repo: string;
}

/**
 * Verified historical summary straight from
 * afrin-511/-agrisense-ai-backend/ml/data/processed/green_chilli_tenkasi.csv
 * (282 records, 2025-01-01 to 2025-11-04, INR/quintal -> INR/kg).
 */
export const TENKASI_CHILLI_HISTORICAL = {
  crop: 'Green Chilli',
  market: 'Tenkasi (Uzhavar Sandhai)',
  rows: 282,
  dateRange: 'Jan – Nov 2025',
  minKg: 30,
  medianKg: 50,
  maxKg: 80,
  lastRecordedDate: '2025-11-04',
  lastRecordedKg: 50,
  recentSeries: [
    { date: '19 Oct', priceKg: 40 },
    { date: '22 Oct', priceKg: 60 },
    { date: '23 Oct', priceKg: 50 },
    { date: '24 Oct', priceKg: 40 },
    { date: '31 Oct', priceKg: 40 },
    { date: '01 Nov', priceKg: 60 },
    { date: '04 Nov', priceKg: 50 },
  ],
};

export async function fetchMlPricePrediction(
  cropName = 'Green Chilli',
  marketName = 'Tenkasi'
): Promise<MlBackendResult> {
  const directBase = String(import.meta.env.VITE_ML_BACKEND_URL || '')
    .trim()
    .replace(/\/+$/, '');

  // 1. Try direct Vite URL if configured locally
  if (directBase) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      const [predRes, metricsRes] = await Promise.all([
        fetch(
          `${directBase}/api/price-prediction?crop=${encodeURIComponent(cropName)}&market=${encodeURIComponent(marketName)}`,
          { signal: controller.signal }
        ),
        fetch(`${directBase}/api/model-metrics`, { signal: controller.signal }).catch(() => null),
      ]);
      clearTimeout(timeout);
      if (predRes.ok) {
        const prediction = (await predRes.json()) as MlPredictionPayload;
        const metricsJson = metricsRes && metricsRes.ok ? await metricsRes.json() : null;
        return {
          connected: true,
          source: 'live_ml_backend',
          prediction,
          predictedPriceKg: Number((prediction.predicted_price / 100).toFixed(1)),
          lastRecordedPriceKg: Number((prediction.last_recorded_price / 100).toFixed(1)),
          metrics: metricsJson?.metrics ?? null,
          repo: 'https://github.com/afrin-511/-agrisense-ai-backend',
        };
      }
    } catch {
      // fall through to proxy
    }
  }

  // 2. Try Vercel serverless proxy /api/ml-prediction
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(
      `/api/ml-prediction?crop=${encodeURIComponent(cropName)}&market=${encodeURIComponent(marketName)}`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    if (!res.ok) throw new Error('Proxy unavailable');
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) throw new Error('Non-JSON response');
    const data = await res.json();
    if (data?.connected && data?.prediction) {
      const pred = data.prediction as MlPredictionPayload;
      return {
        connected: true,
        source: 'live_ml_backend',
        prediction: pred,
        predictedPriceKg: Number((pred.predicted_price / 100).toFixed(1)),
        lastRecordedPriceKg: Number((pred.last_recorded_price / 100).toFixed(1)),
        metrics: data.metrics ?? null,
        repo: data.repo,
      };
    }
    return {
      connected: false,
      source: data?.source || 'dataset_snapshot',
      reason: data?.reason,
      repo: 'https://github.com/afrin-511/-agrisense-ai-backend',
    };
  } catch {
    return {
      connected: false,
      source: 'dataset_snapshot',
      reason: 'Deploy afrin-511/-agrisense-ai-backend on Render & set ML_BACKEND_URL in Vercel.',
      repo: 'https://github.com/afrin-511/-agrisense-ai-backend',
    };
  }
}
