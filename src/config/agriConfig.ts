/**
 * Single Source of Truth for all spoilage rates, storage fees, and transport costs.
 * Every parameter explicitly lists its source and whether it is 'sourced' or 'assumed'.
 */
export interface ConfigParam<T = number> {
  value: T;
  unit: string;
  source: string;
  status: 'sourced' | 'assumed';
}

export const AGRI_CONFIG = {
  spoilage: {
    packingLossPct: {
      value: 2.0,
      unit: '%',
      source: 'ICAR-CIPHET post-harvest handling loss range (typically 1.5–3% during sorting/packing)',
      status: 'assumed',
    } satisfies ConfigParam,
    ambientBaseDailyRate: {
      value: 0.0115,
      unit: 'fraction/day',
      source: 'Exponential decay approximation calibrated to crop ambient shelf-life tables in agriData.ts',
      status: 'assumed',
    } satisfies ConfigParam,
    coldBaseDailyRate: {
      value: 0.0045,
      unit: 'fraction/day',
      source: 'Reduced respiration approximation at ideal cold-room temperature',
      status: 'assumed',
    } satisfies ConfigParam,
    thermalBasePerDegC: {
      value: 1.062,
      unit: 'multiplier/°C',
      source: 'Q10-inspired respiration acceleration approximation (~1.8x per +10°C above ideal)',
      status: 'assumed',
    } satisfies ConfigParam,
    coldTempOffsetC: {
      value: 1.5,
      unit: '°C',
      source: 'Typical cold-room thermostat variation above crop ideal temperature',
      status: 'assumed',
    } satisfies ConfigParam,
    highHumidityThresholdPct: {
      value: 78,
      unit: '%',
      source: 'Common fungal spoilage threshold for fresh horticultural produce',
      status: 'assumed',
    } satisfies ConfigParam,
    highHumidityMultiplier: {
      value: 1.18,
      unit: 'x',
      source: 'Mold/rot acceleration penalty when RH > 78%',
      status: 'assumed',
    } satisfies ConfigParam,
    lowHumidityThresholdPct: {
      value: 45,
      unit: '%',
      source: 'Common wilting/moisture-loss threshold in dry heat',
      status: 'assumed',
    } satisfies ConfigParam,
    lowHumidityMultiplier: {
      value: 1.12,
      unit: 'x',
      source: 'Weight-loss/shrivelling penalty when RH < 45%',
      status: 'assumed',
    } satisfies ConfigParam,
    transitLossPctPerHour: {
      value: 0.65,
      unit: '%/hour',
      source: 'Open-truck transport delay loss coefficient (scaled by crop perishability & heat)',
      status: 'assumed',
    } satisfies ConfigParam,
    sellTodayTransitShare: {
      value: 0.14,
      unit: 'share',
      source: 'Local mandi uses shorter trip than long-haul city transport',
      status: 'assumed',
    } satisfies ConfigParam,
    cityTransitShare: {
      value: 0.82,
      unit: 'share',
      source: 'Inter-district open-truck exposure factor',
      status: 'assumed',
    } satisfies ConfigParam,
    coldPackingFactor: {
      value: 0.65,
      unit: 'share',
      source: 'Pre-cooled crate handling lowers mechanical bruise loss',
      status: 'assumed',
    } satisfies ConfigParam,
    gradePenaltyHighLoss: {
      value: 0.78,
      unit: 'price multiplier',
      source: 'Market discount when >18% of ambient lot is damaged',
      status: 'assumed',
    } satisfies ConfigParam,
    gradePenaltyMedLoss: {
      value: 0.88,
      unit: 'price multiplier',
      source: 'Market discount when 10–18% of ambient lot is damaged',
      status: 'assumed',
    } satisfies ConfigParam,
    gradePenaltyLowLoss: {
      value: 0.95,
      unit: 'price multiplier',
      source: 'Minor freshness discount when holding produce outside cold store',
      status: 'assumed',
    } satisfies ConfigParam,
  },
  costs: {
    localTransportPerKg: {
      value: 0.35,
      unit: '₹/kg',
      source: 'Typical short-distance local mandi loading + tempo rate',
      status: 'assumed',
    } satisfies ConfigParam,
    localTransportFixed: {
      value: 320,
      unit: '₹/trip',
      source: 'Base mini-tempo minimum fare in Tamil Nadu towns',
      status: 'assumed',
    } satisfies ConfigParam,
    coldTransportPerKg: {
      value: 0.42,
      unit: '₹/kg',
      source: 'Local cold-storage drop + pickup handling rate',
      status: 'assumed',
    } satisfies ConfigParam,
    coldTransportFixed: {
      value: 380,
      unit: '₹/trip',
      source: 'Base trip fee to nearest cold storage facility',
      status: 'assumed',
    } satisfies ConfigParam,
    cityTransportPerKgKm: {
      value: 0.016,
      unit: '₹/kg/km',
      source: 'Inter-district truck freight approximation',
      status: 'assumed',
    } satisfies ConfigParam,
    cityTransportFixed: {
      value: 950,
      unit: '₹/trip',
      source: 'Base loading, toll & market entry fee for outstation mandi',
      status: 'assumed',
    } satisfies ConfigParam,
    buyerTransportPerKgKm: {
      value: 0.015,
      unit: '₹/kg/km',
      source: 'Direct buyer pickup / delivery transport approximation',
      status: 'assumed',
    } satisfies ConfigParam,
    buyerTransportFixed: {
      value: 280,
      unit: '₹/trip',
      source: 'Minimum local dispatch trip fee',
      status: 'assumed',
    } satisfies ConfigParam,
  },
  thresholds: {
    highRiskLossPct: {
      value: 14,
      unit: '%',
      source: 'Decision rubric: >= 14% spoilage classified as High Risk',
      status: 'assumed',
    } satisfies ConfigParam,
    mediumRiskLossPct: {
      value: 7,
      unit: '%',
      source: 'Decision rubric: 7–13.9% spoilage classified as Medium Risk',
      status: 'assumed',
    } satisfies ConfigParam,
    cityMinSampleRatioClamps: {
      value: 0.65,
      unit: 'min ratio',
      source: 'Sanity lower bound for cross-district recorded snapshot ratio',
      status: 'assumed',
    } satisfies ConfigParam,
  },
  data: {
    pricePercentilesFile: {
      value: 0,
      unit: 'json',
      source: 'Derived from backend/ml/data/processed/*.csv via compute_price_stats.py (CEDA 2020-2023 + Agmarknet 2025)',
      status: 'sourced',
    } satisfies ConfigParam,
  },
};
