import {
  CropId,
  DailyWeatherForecast,
  DistrictInfo,
  FarmerProfile,
  ForecastOutput,
  HarvestInput,
  Language,
  RiskLevel,
  SaleHistoryItem,
  WeatherForecastBundle,
  WeatherLive,
} from '../types';
import { buildMarketNodesForDistrict } from '../data/agriData';
import { runAgriSenseForecast } from '../engine/aiEngine';

export interface LiveMandiPrice {
  source: 'live_agmarknet' | 'estimated';
  cropId?: CropId;
  district?: string;
  modalPriceKg: number | null;
  minPriceKg?: number;
  maxPriceKg?: number;
  marketName?: string;
  arrivalDate?: string;
  scope?: 'district' | 'state';
}

export interface AskAIResponse {
  source: 'gemini_live' | 'local_fallback';
  reply: string | null;
  model?: string;
  reason?: string;
}

const FARMER_KEY = 'agrisense_farmer_v1';
const HISTORY_KEY = 'agrisense_history_v1';
const WEATHER_CACHE_PREFIX = 'agrisense_weather_';

/**
 * Modular Backend API layer matching the AGRISENSE AI architecture:
 *   FARMER DATA | BUYER DATA | MARKET DATA -> AI INTELLIGENCE
 * Uses real Open-Meteo API (free, zero key) + localStorage persistence.
 */
const DAY_NAMES_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_NAMES_TA = ['ஞாயி', 'திங்', 'செவ்', 'புத', 'வியா', 'வெள்', 'சனி'];
const FULL_DAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const FULL_DAY_TA = ['ஞாயிற்றுக்கிழமை', 'திங்கட்கிழமை', 'செவ்வாய்க்கிழமை', 'புதன்கிழமை', 'வியாழக்கிழமை', 'வெள்ளிக்கிழமை', 'சனிக்கிழமை'];

function classifyDayWeather(wmo: number, rainProb: number, rainMm: number, maxTemp: number): {
  condition: DailyWeatherForecast['condition'];
  risk: RiskLevel;
  riskTag: { en: string; ta: string };
} {
  if (wmo >= 95 || rainMm >= 15 || rainProb >= 75) {
    return {
      condition: wmo >= 95 ? 'storm' : 'rain',
      risk: 'high',
      riskTag: { en: 'Heavy Rain', ta: 'கனமழை' },
    };
  }
  if (maxTemp >= 37) {
    return {
      condition: 'sunny',
      risk: 'high',
      riskTag: { en: 'Heatwave', ta: 'கடும் வெயில்' },
    };
  }
  if (wmo >= 51 || rainProb >= 45 || rainMm >= 3) {
    return {
      condition: 'rain',
      risk: 'medium',
      riskTag: { en: 'Rain Risk', ta: 'மழை அபாயம்' },
    };
  }
  if (maxTemp >= 34) {
    return {
      condition: 'sunny',
      risk: 'medium',
      riskTag: { en: 'High Heat', ta: 'அதிக வெப்பம்' },
    };
  }
  return {
    condition: wmo >= 2 ? 'cloudy' : 'sunny',
    risk: 'low',
    riskTag: { en: 'Safe Day', ta: 'பாதுகாப்பு' },
  };
}

/**
 * Linear recursion to find the highest-risk weather day across the 7-day forecast.
 */
function findHighestRiskDayRecursive(
  days: DailyWeatherForecast[],
  index = 0,
  best: DailyWeatherForecast | null = null
): DailyWeatherForecast | null {
  if (index >= days.length) return best;
  const cur = days[index];
  const score = (d: DailyWeatherForecast) =>
    d.rainProbPct * 0.9 + d.rainMm * 3 + Math.max(0, d.maxTempC - 32) * 8;
  const nextBest = !best || score(cur) > score(best) ? cur : best;
  return findHighestRiskDayRecursive(days, index + 1, nextBest);
}

function buildDispatchAdvice(days: DailyWeatherForecast[], source: 'live' | 'cached'): WeatherForecastBundle {
  const hazard = findHighestRiskDayRecursive(days);
  const hazardIdx = hazard ? days.findIndex((d) => d.date === hazard.date) : -1;

  // Pick safest dispatch day BEFORE the hazard (or earliest low-risk day)
  let bestDay = days[0];
  if (hazard && hazard.risk !== 'low') {
    const earlierSafe = days.slice(0, Math.max(1, hazardIdx)).find((d) => d.risk === 'low');
    if (earlierSafe) {
      bestDay = earlierSafe;
    } else if (hazardIdx > 0) {
      bestDay = days[hazardIdx - 1];
    } else {
      const laterSafe = days.find((d) => d.risk === 'low');
      if (laterSafe) bestDay = laterSafe;
    }
  } else {
    bestDay = days.find((d) => d.risk === 'low') ?? days[0];
  }

  const bestIdx = new Date(bestDay.date + 'T00:00:00').getDay();
  const hazIdx = hazard ? new Date(hazard.date + 'T00:00:00').getDay() : 0;
  const bestFullEn = bestDay.dayLabel === 'Today' ? 'Today morning' : `${FULL_DAY_EN[bestIdx]} morning`;
  const bestFullTa = bestDay.dayLabel === 'Today' ? 'இன்று காலை' : `${FULL_DAY_TA[bestIdx]} காலை`;
  const hazFullEn = hazard ? FULL_DAY_EN[hazIdx] : '';
  const hazFullTa = hazard ? FULL_DAY_TA[hazIdx] : '';

  let severity: RiskLevel = 'low';
  let alertTitle = {
    en: 'Clear 7-Day Dispatch Window',
    ta: 'அடுத்த 7 நாட்கள் பாதுகாப்பான வானிலை',
  };
  let alertMessage = {
    en: `Smooth weather ahead! Safe to schedule harvest dispatch or cold-store pickup around ${bestFullEn}.`,
    ta: `அடுத்த வாரம் வானிலை சாதகமாக உள்ளது. ${bestFullTa} அறுவடை அல்லது விற்பனை செய்யலாம்.`,
  };

  if (hazard && hazard.risk === 'high' && hazard.condition !== 'sunny') {
    severity = 'high';
    alertTitle = {
      en: `${hazFullEn} Heavy Rain Alert (${hazard.rainProbPct}%)`,
      ta: `${hazFullTa} கனமழை எச்சரிக்கை (${hazard.rainProbPct}%)`,
    };
    alertMessage = {
      en: `${hazFullEn} expects ~${hazard.rainMm} mm rain (${hazard.rainProbPct}% chance) — dispatch ${bestFullEn} or move crates to cold storage to avoid transit delay & rot!`,
      ta: `${hazFullTa} சுமார் ${hazard.rainMm} மி.மீ மழை (${hazard.rainProbPct}% வாய்ப்பு) — தாமதம் & அழுகலை தவிர்க்க ${bestFullTa} அனுப்புங்கள் அல்லது குளிர் சேமிப்பில் வையுங்கள்!`,
    };
  } else if (hazard && hazard.risk === 'high' && hazard.maxTempC >= 37) {
    severity = 'high';
    alertTitle = {
      en: `${hazFullEn} Extreme Heat Alert (${hazard.maxTempC}°C)`,
      ta: `${hazFullTa} கடும் வெயில் எச்சரிக்கை (${hazard.maxTempC}°C)`,
    };
    alertMessage = {
      en: `Afternoon heat hits ${hazard.maxTempC}°C on ${hazFullEn} — avoid open-truck delays! Dispatch at 5–7 AM on ${bestFullEn} or pre-cool produce.`,
      ta: `${hazFullTa} மதியம் ${hazard.maxTempC}°C வெப்பம் — திறந்த லாரி பயணத்தை தவிர்த்து ${bestFullTa} 5–7 மணிக்குள் அனுப்புங்கள்!`,
    };
  } else if (hazard && hazard.risk === 'medium') {
    severity = 'medium';
    const isRain = hazard.condition === 'rain';
    alertTitle = {
      en: isRain
        ? `${hazFullEn} Rain Risk (${hazard.rainProbPct}%)`
        : `${hazFullEn} High Heat (${hazard.maxTempC}°C)`,
      ta: isRain
        ? `${hazFullTa} மழை அபாயம் (${hazard.rainProbPct}%)`
        : `${hazFullTa} அதிக வெப்பம் (${hazard.maxTempC}°C)`,
    };
    alertMessage = {
      en: isRain
        ? `Possible showers on ${hazFullEn} (${hazard.rainMm} mm) — plan covered crates & aim for ${bestFullEn}.`
        : `Warm peak of ${hazard.maxTempC}°C on ${hazFullEn} — prefer early morning dispatch on ${bestFullEn}.`,
      ta: isRain
        ? `${hazFullTa} மழை பெய்ய வாய்ப்பு (${hazard.rainMm} மி.மீ) — மூடிய கிரேட்களுடன் ${bestFullTa} அனுப்புங்கள்.`
        : `${hazFullTa} ${hazard.maxTempC}°C வெப்பம் — அதிகாலை ${bestFullTa} அனுப்புவது சிறந்தது.`,
    };
  }

  return {
    days,
    source,
    updatedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    severity,
    hazardDay: hazard ?? undefined,
    bestDispatchDay: bestFullEn,
    bestDispatchDayTa: bestFullTa,
    alertTitle,
    alertMessage,
  };
}

export const backendApi = {
  getFarmerProfile(): FarmerProfile | null {
    try {
      const raw = localStorage.getItem(FARMER_KEY);
      return raw ? (JSON.parse(raw) as FarmerProfile) : null;
    } catch {
      return null;
    }
  },

  saveFarmerProfile(profile: FarmerProfile): void {
    localStorage.setItem(FARMER_KEY, JSON.stringify(profile));
  },

  clearFarmerProfile(): void {
    localStorage.removeItem(FARMER_KEY);
  },

  getHistory(): SaleHistoryItem[] {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw) return JSON.parse(raw) as SaleHistoryItem[];
    } catch {
      // fall through
    }
    // Seed 2 realistic past savings entries for rich instant demo feel
    const seed: SaleHistoryItem[] = [
      {
        id: 'hist-seed-1',
        date: '18 Dec 2026',
        cropId: 'tomato',
        crates: 60,
        kg: 1500,
        recommendedOption: 'Cold Store 7d',
        expectedProfit: 32400,
        savedAmount: 8600,
        actualPriceKg: 23,
      },
      {
        id: 'hist-seed-2',
        date: '04 Dec 2026',
        cropId: 'onion',
        crates: 35,
        kg: 1750,
        recommendedOption: 'Sell to FPO Direct',
        expectedProfit: 44100,
        savedAmount: 6200,
      },
    ];
    localStorage.setItem(HISTORY_KEY, JSON.stringify(seed));
    return seed;
  },

  addHistoryItem(item: SaleHistoryItem): SaleHistoryItem[] {
    const current = this.getHistory();
    const updated = [item, ...current].slice(0, 20);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    return updated;
  },

  updateHistoryFeedback(id: string, actualPriceKg: number): SaleHistoryItem[] {
    const current = this.getHistory();
    const updated = current.map((item) =>
      item.id === id ? { ...item, actualPriceKg } : item
    );
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    return updated;
  },

  async fetchLiveWeather(district: DistrictInfo): Promise<WeatherLive> {
    const cacheKey = `${WEATHER_CACHE_PREFIX}${district.id}`;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${district.lat}&longitude=${district.lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=Asia%2FKolkata`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) throw new Error('Weather API error');
      const data = await res.json();
      const cur = data.current;
      const wmo = Number(cur.weather_code ?? 0);
      const condition =
        wmo >= 61 ? 'Rainy' : wmo >= 45 ? 'Hazy' : wmo >= 2 ? 'Partly Cloudy' : 'Sunny / Clear';
      const weather: WeatherLive = {
        tempC: Math.round(Number(cur.temperature_2m ?? district.defaultTempC)),
        humidityPct: Math.round(Number(cur.relative_humidity_2m ?? district.defaultHumidity)),
        windKmh: Math.round(Number(cur.wind_speed_10m ?? 11)),
        condition,
        source: 'live',
        updatedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      };
      localStorage.setItem(cacheKey, JSON.stringify(weather));
      return weather;
    } catch {
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) return { ...(JSON.parse(cached) as WeatherLive), source: 'cached' };
      } catch {
        // ignore
      }
      return {
        tempC: district.defaultTempC,
        humidityPct: district.defaultHumidity,
        windKmh: 12,
        condition: 'Sunny / Warm',
        source: 'cached',
        updatedAt: 'Offline est.',
      };
    }
  },

  async fetch7DayWeatherForecast(district: DistrictInfo): Promise<WeatherForecastBundle> {
    const cacheKey = `${WEATHER_CACHE_PREFIX}7d_${district.id}`;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${district.lat}&longitude=${district.lng}&daily=temperature_2m_max,precipitation_probability_max,precipitation_sum,weather_code&forecast_days=7&timezone=Asia%2FKolkata`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) throw new Error('7-day forecast unavailable');
      const data = await res.json();
      const d = data.daily;
      if (!Array.isArray(d?.time) || d.time.length === 0) throw new Error('Empty forecast');

      const days: DailyWeatherForecast[] = d.time.slice(0, 7).map((dateStr: string, i: number) => {
        const dt = new Date(dateStr + 'T00:00:00');
        const maxTempC = Math.round(Number(d.temperature_2m_max?.[i] ?? district.defaultTempC));
        const rainProbPct = Math.round(Number(d.precipitation_probability_max?.[i] ?? 15));
        const rainMm = Number(Number(d.precipitation_sum?.[i] ?? 0).toFixed(1));
        const weatherCode = Number(d.weather_code?.[i] ?? 1);
        const cls = classifyDayWeather(weatherCode, rainProbPct, rainMm, maxTempC);
        return {
          date: dateStr,
          dayLabel: i === 0 ? 'Today' : DAY_NAMES_EN[dt.getDay()],
          dayLabelTa: i === 0 ? 'இன்று' : DAY_NAMES_TA[dt.getDay()],
          maxTempC,
          rainProbPct,
          rainMm,
          weatherCode,
          ...cls,
        };
      });

      const bundle = buildDispatchAdvice(days, 'live');
      localStorage.setItem(cacheKey, JSON.stringify(bundle));
      return bundle;
    } catch {
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) return { ...(JSON.parse(cached) as WeatherForecastBundle), source: 'cached' };
      } catch {
        // ignore
      }
      // Graceful offline fallback forecast
      const fallbackDays: DailyWeatherForecast[] = Array.from({ length: 7 }, (_, i) => {
        const dt = new Date();
        dt.setDate(dt.getDate() + i);
        const dateStr = dt.toISOString().slice(0, 10);
        const maxTempC = district.defaultTempC + (i === 3 ? 2 : i === 5 ? -2 : 0);
        const rainProbPct = i === 4 ? 62 : i === 5 ? 38 : 14;
        const rainMm = i === 4 ? 8.5 : i === 5 ? 2.1 : 0;
        const wmo = i === 4 ? 61 : i === 5 ? 3 : 0;
        const cls = classifyDayWeather(wmo, rainProbPct, rainMm, maxTempC);
        return {
          date: dateStr,
          dayLabel: i === 0 ? 'Today' : DAY_NAMES_EN[dt.getDay()],
          dayLabelTa: i === 0 ? 'இன்று' : DAY_NAMES_TA[dt.getDay()],
          maxTempC,
          rainProbPct,
          rainMm,
          weatherCode: wmo,
          ...cls,
        };
      });
      return buildDispatchAdvice(fallbackDays, 'cached');
    }
  },

  computeForecast(
    input: HarvestInput,
    district: DistrictInfo,
    liveModalPriceKg?: number | null
  ) {
    const marketNodes = buildMarketNodesForDistrict(district, input.cropId, input.transportDelayHours);
    const forecast: ForecastOutput = runAgriSenseForecast(
      input,
      district,
      marketNodes,
      liveModalPriceKg
    );
    return { marketNodes, forecast };
  },

  async fetchLiveMandiPrice(district: DistrictInfo, cropId: CropId): Promise<LiveMandiPrice> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const url = `/api/mandi-prices?district=${encodeURIComponent(district.name)}&crop=${encodeURIComponent(cropId)}`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) throw new Error('Mandi endpoint unavailable');
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) throw new Error('Non-JSON response');
      return (await res.json()) as LiveMandiPrice;
    } catch {
      return { source: 'estimated', modalPriceKg: null };
    }
  },

  async askGeminiAI(payload: {
    question: string;
    lang: Language;
    district: string;
    crop: string;
    crates: number;
    kg: number;
    localRateKg: number;
    rateSource: string;
    tempC: number;
    humidityPct: number;
    bestPlan: string;
    bestNet: number;
    worstPlan: string;
    worstLostCrates: number;
    topRisk: string;
  }): Promise<AskAIResponse> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      const res = await fetch('/api/ask-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!res.ok) throw new Error('Ask AI endpoint unavailable');
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) throw new Error('Non-JSON response');
      return (await res.json()) as AskAIResponse;
    } catch {
      return { source: 'local_fallback', reply: null };
    }
  },
};
