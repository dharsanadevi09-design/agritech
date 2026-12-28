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
  let directError: string | undefined;

  // 1. Try direct Vite URL if configured locally or in build env
  if (directBase) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const [predRes, metricsRes] = await Promise.all([
        fetch(
          `${directBase}/api/price-prediction?crop=${encodeURIComponent(cropName)}&market=${encodeURIComponent(marketName)}`,
          { signal: controller.signal }
        ),
        fetch(`${directBase}/api/model-metrics`, { signal: controller.signal }).catch(() => null),
      ]);
      if (predRes.ok) {
        const prediction = (await predRes.json()) as MlPredictionPayload;
        if (
          typeof prediction?.predicted_price === 'number' &&
          typeof prediction?.last_recorded_price === 'number'
        ) {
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
        directError = 'VITE_ML_BACKEND_URL returned an unexpected JSON schema.';
      } else {
        directError = `ML backend returned HTTP ${predRes.status} from ${directBase}.`;
      }
    } catch (err) {
      directError =
        err instanceof Error
          ? `Unable to reach ${directBase}: ${err.message}`
          : `Unable to reach ${directBase}.`;
    } finally {
      clearTimeout(timeout);
    }
  }

  // 2. Try Vercel serverless proxy /api/ml-prediction
  const proxyController = new AbortController();
  const proxyTimeout = setTimeout(() => proxyController.abort(), 25000);
  try {
    const res = await fetch(
      `/api/ml-prediction?crop=${encodeURIComponent(cropName)}&market=${encodeURIComponent(marketName)}`,
      { signal: proxyController.signal }
    );
    if (!res.ok) throw new Error('Proxy unavailable');
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) throw new Error('Non-JSON response');
    const data = await res.json();
    if (
      data?.connected &&
      data?.prediction &&
      typeof data.prediction.predicted_price === 'number' &&
      typeof data.prediction.last_recorded_price === 'number'
    ) {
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
      reason: directError || data?.reason,
      repo: 'https://github.com/afrin-511/-agrisense-ai-backend',
    };
  } catch {
    return {
      connected: false,
      source: 'dataset_snapshot',
      reason:
        directError ||
        'Deploy afrin-511/-agrisense-ai-backend on Render & set ML_BACKEND_URL in Vercel (or VITE_ML_BACKEND_URL in .env.local).',
      repo: 'https://github.com/afrin-511/-agrisense-ai-backend',
    };
  } finally {
    clearTimeout(proxyTimeout);
  }
}
