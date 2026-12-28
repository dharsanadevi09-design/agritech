import {
  DistrictInfo,
  FarmerProfile,
  ForecastOutput,
  HarvestInput,
  SaleHistoryItem,
  WeatherLive,
} from '../types';
import { buildMarketNodesForDistrict } from '../data/agriData';
import { runAgriSenseForecast } from '../engine/aiEngine';

const FARMER_KEY = 'agrisense_farmer_v1';
const HISTORY_KEY = 'agrisense_history_v1';
const WEATHER_CACHE_PREFIX = 'agrisense_weather_';

/**
 * Modular Backend API layer matching the AGRISENSE AI architecture:
 *   FARMER DATA | BUYER DATA | MARKET DATA -> AI INTELLIGENCE
 * Uses real Open-Meteo API (free, zero key) + localStorage persistence.
 */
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

  computeForecast(input: HarvestInput, district: DistrictInfo) {
    const marketNodes = buildMarketNodesForDistrict(district, input.cropId, input.transportDelayHours);
    const forecast: ForecastOutput = runAgriSenseForecast(input, district, marketNodes);
    return { marketNodes, forecast };
  },
};
