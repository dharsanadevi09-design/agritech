/**
 * Vercel Serverless Proxy: /api/ml-prediction
 * Connects safely to the teammate FastAPI ML backend:
 * https://github.com/afrin-511/-agrisense-ai-backend
 * Set ML_BACKEND_URL in Vercel Environment Variables once deployed on Render.
 */
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const baseUrl = String(process.env.ML_BACKEND_URL || process.env.VITE_ML_BACKEND_URL || '')
    .trim()
    .replace(/\/+$/, '');

  const action = String(req.query.action || 'predict').trim().toLowerCase();
  const crop = String(req.query.crop || 'Green Chilli').trim();
  const market = String(req.query.market || 'Tenkasi').trim();

  if (!baseUrl) {
    return res.status(200).json({
      connected: false,
      source: 'dataset_snapshot',
      reason: 'ML_BACKEND_URL not configured in Vercel Environment Variables yet.',
      repo: 'https://github.com/afrin-511/-agrisense-ai-backend',
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    // Allow frontend to auto-discover newly trained crops & markets from FastAPI
    if (action === 'supported-options') {
      const optRes = await fetch(`${baseUrl}/api/supported-options`, {
        signal: controller.signal,
      });
      if (!optRes.ok) {
        return res.status(200).json({
          connected: false,
          crops: [],
          markets: [],
          reason: `ML backend returned HTTP ${optRes.status} for supported-options`,
          repo: 'https://github.com/afrin-511/-agrisense-ai-backend',
        });
      }
      const options = await optRes.json();
      return res.status(200).json({
        connected: true,
        crops: Array.isArray(options?.crops) ? options.crops : [],
        markets: Array.isArray(options?.markets) ? options.markets : [],
        algorithm: options?.algorithm || null,
        dataset: options?.dataset || null,
        repo: 'https://github.com/afrin-511/-agrisense-ai-backend',
      });
    }

    const predUrl = `${baseUrl}/api/price-prediction?crop=${encodeURIComponent(crop)}&market=${encodeURIComponent(market)}`;
    const metricsUrl = `${baseUrl}/api/model-metrics?crop=${encodeURIComponent(crop)}&market=${encodeURIComponent(market)}`;

    const [predRes, metricsRes] = await Promise.all([
      fetch(predUrl, { signal: controller.signal }),
      fetch(metricsUrl, { signal: controller.signal }).catch(() => null),
    ]);

    if (!predRes.ok) {
      const errText = await predRes.text();
      return res.status(200).json({
        connected: false,
        source: 'unsupported_or_error',
        reason: `ML backend returned HTTP ${predRes.status}: ${errText.slice(0, 120)}`,
        repo: 'https://github.com/afrin-511/-agrisense-ai-backend',
      });
    }

    const prediction = await predRes.json();
    if (
      !prediction ||
      typeof prediction.predicted_price !== 'number' ||
      typeof prediction.last_recorded_price !== 'number'
    ) {
      return res.status(200).json({
        connected: false,
        source: 'unsupported_or_error',
        reason: 'Configured ML_BACKEND_URL did not return the expected AgriSense FastAPI prediction schema.',
        repo: 'https://github.com/afrin-511/-agrisense-ai-backend',
      });
    }

    const metricsData = metricsRes && metricsRes.ok ? await metricsRes.json() : null;

    return res.status(200).json({
      connected: true,
      source: 'live_ml_backend',
      prediction,
      metrics: metricsData?.metrics ?? null,
      repo: 'https://github.com/afrin-511/-agrisense-ai-backend',
    });
  } catch (err) {
    return res.status(200).json({
      connected: false,
      source: 'dataset_snapshot',
      reason: err instanceof Error ? err.message : 'Unable to reach FastAPI ML backend',
      repo: 'https://github.com/afrin-511/-agrisense-ai-backend',
    });
  } finally {
    clearTimeout(timeout);
  }
}
