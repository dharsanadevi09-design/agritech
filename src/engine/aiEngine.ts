import {
  BottleneckStage,
  BuyerMatch,
  ConfidenceLevel,
  DemandTrend,
  DistrictInfo,
  ForecastOutput,
  HarvestInput,
  MarketNode,
  PriceForecastPoint,
  RiskLevel,
  ScenarioResult,
  SpoilagePoint,
} from '../types';
import { CROPS, DISTRICTS } from '../data/agriData';
import { AGRI_CONFIG } from '../config/agriConfig';
import rawPriceStats from '../data/priceStats.json';
import { analyzeBuyerTrust } from './aiSecurity';

interface PctBand {
  p10: number;
  p50: number;
  p90: number;
  n: number;
}

interface MlEval {
  mlMaeQtl: number;
  naiveMaeQtl: number;
  beatsBaseline: boolean;
  predChangePct: number;
  testRows: number;
}

interface PairStat {
  cropId: string;
  districtId: string;
  source: string;
  dataDate: string;
  nDays: number;
  trend: DemandTrend;
  d3: PctBand | null;
  d7: PctBand | null;
  ml3: MlEval | null;
  ml7: MlEval | null;
  recent: { date: string; priceKg: number }[];
}

interface CropPoolStat {
  cropId: string;
  source: string;
  dataDate: string;
  d3: PctBand | null;
  d7: PctBand | null;
}

interface SnapshotEntry {
  priceKg: number;
  minKg: number;
  maxKg: number;
  market: string;
  date: string;
}

interface PriceStatsDataset {
  arrivalsAvailable: boolean;
  snapshot2025Date: string;
  globalFallback: { d3: PctBand; d7: PctBand };
  pairs: Record<string, PairStat>;
  cropPool: Record<string, CropPoolStat>;
  snapshot2025: Record<string, SnapshotEntry>;
}

const PRICE_STATS = rawPriceStats as unknown as PriceStatsDataset;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function formatINR(num: number): string {
  return '₹' + Math.round(num).toLocaleString('en-IN');
}

function riskFromLoss(lossPct: number): RiskLevel {
  if (lossPct >= AGRI_CONFIG.thresholds.highRiskLossPct.value) return 'high';
  if (lossPct >= AGRI_CONFIG.thresholds.mediumRiskLossPct.value) return 'medium';
  return 'low';
}

function riskFromPriceDrop(dropPctAbs: number): RiskLevel {
  if (dropPctAbs >= 15) return 'high';
  if (dropPctAbs >= 8) return 'medium';
  return 'low';
}

function matchDistrictIdByCityName(cityMandiName: string): string | null {
  const lower = cityMandiName.toLowerCase();
  if (lower.includes('trichy')) return 'tiruchirappalli';
  const match = DISTRICTS.find((d) => lower.includes(d.name.toLowerCase()));
  return match ? match.id : null;
}

/**
 * Biological Q10-inspired post-harvest spoilage decay rate using AGRI_CONFIG.
 */
function dailyDecayRate(
  tempC: number,
  humidityPct: number,
  idealTempC: number,
  q10Perishability: number,
  isCold: boolean
): number {
  const s = AGRI_CONFIG.spoilage;
  const effectiveTemp = isCold ? idealTempC + s.coldTempOffsetC.value : tempC;
  const tempExcess = Math.max(0, effectiveTemp - idealTempC);
  const thermalFactor = Math.pow(s.thermalBasePerDegC.value, tempExcess);
  const humidityStress =
    humidityPct > s.highHumidityThresholdPct.value
      ? s.highHumidityMultiplier.value
      : humidityPct < s.lowHumidityThresholdPct.value
      ? s.lowHumidityMultiplier.value
      : 1.0;

  if (isCold) {
    return clamp(s.coldBaseDailyRate.value * q10Perishability * (humidityStress * 0.95), 0.0025, 0.02);
  }
  return clamp(s.ambientBaseDailyRate.value * q10Perishability * thermalFactor * humidityStress, 0.008, 0.14);
}

/**
 * Recursively computes the post-harvest spoilage decay curve day-by-day (Day 0 -> maxDays).
 */
export function buildSpoilageCurveRecursive(
  day: number,
  maxDays: number,
  ambRate: number,
  coldRate: number,
  transitLossPct: number,
  acc: SpoilagePoint[] = []
): SpoilagePoint[] {
  if (day > maxDays) return acc;

  const ambRemaining = 100 * Math.exp(-ambRate * day);
  const coldRemaining = 100 * Math.exp(-coldRate * day);
  const transitRemaining = clamp(ambRemaining - (day >= 1 ? transitLossPct * 0.45 : 0), 15, 100);

  acc.push({
    day,
    label: day === 0 ? 'Day 0' : `Day ${day}`,
    ambientPct: Number(ambRemaining.toFixed(1)),
    coldPct: Number(coldRemaining.toFixed(1)),
    transitImpactPct: Number(transitRemaining.toFixed(1)),
  });

  return buildSpoilageCurveRecursive(day + 1, maxDays, ambRate, coldRate, transitLossPct, acc);
}

/**
 * Recursively builds the empirical P10 / P50 / P90 price-risk fan from real
 * historical percentile changes (no invented upward rebound bias).
 */
export function buildPriceFanRecursive(
  day: number,
  maxDays: number,
  todayBasePrice: number,
  p10EndPct: number,
  p50EndPct: number,
  p90EndPct: number,
  acc: PriceForecastPoint[] = []
): PriceForecastPoint[] {
  if (day > maxDays) return acc;

  if (day === 0) {
    acc.push({
      dayOffset: 0,
      label: 'Today',
      actual: todayBasePrice,
      p10: todayBasePrice,
      p50: todayBasePrice,
      p90: todayBasePrice,
    });
  } else {
    const scale = Math.sqrt(day / Math.max(1, maxDays));
    const p10 = Number(Math.max(1, todayBasePrice * (1 + p10EndPct * scale)).toFixed(1));
    const p50 = Number(Math.max(1, todayBasePrice * (1 + p50EndPct * (day / Math.max(1, maxDays)))).toFixed(1));
    const p90 = Number(Math.max(p50, todayBasePrice * (1 + p90EndPct * scale)).toFixed(1));
    acc.push({ dayOffset: day, label: `+${day}d`, p10, p50, p90 });
  }

  return buildPriceFanRecursive(day + 1, maxDays, todayBasePrice, p10EndPct, p50EndPct, p90EndPct, acc);
}

/**
 * Recursively sums total season savings (₹) from harvest history.
 */
export function calculateTotalSavedRecursive(
  items: { savedAmount: number }[],
  index = 0
): number {
  if (index >= items.length) return 0;
  return items[index].savedAmount + calculateTotalSavedRecursive(items, index + 1);
}

export function runAgriSenseForecast(
  input: HarvestInput,
  district: DistrictInfo,
  marketNodes: MarketNode[],
  liveModalPriceKg?: number | null
): ForecastOutput {
  const crop = CROPS[input.cropId];
  const sCfg = AGRI_CONFIG.spoilage;
  const cCfg = AGRI_CONFIG.costs;
  const totalKg = Math.round(input.crates * crop.crateKg);
  const holdDays = clamp(input.storageDays, 3, 10);
  const horizonKey: 'd3' | 'd7' = holdDays <= 4 ? 'd3' : 'd7';

  // 1. Packing & Transit loss (sourced from single AGRI_CONFIG file)
  const packingLossPct = sCfg.packingLossPct.value;
  const heatMultiplier = input.ambientTempC >= 34 ? 1.38 : input.ambientTempC >= 30 ? 1.18 : 1.0;
  const rawTransitLossPct = clamp(
    input.transportDelayHours * sCfg.transitLossPctPerHour.value * crop.q10Perishability * heatMultiplier,
    0.8,
    38
  );
  const transitLossPct = Number(rawTransitLossPct.toFixed(1));

  // 2. Spoilage Decay Curve (Day 0..holdDays)
  const ambRate = dailyDecayRate(
    input.ambientTempC,
    input.humidityPct,
    crop.idealTempC,
    crop.q10Perishability,
    false
  );
  const coldRate = dailyDecayRate(
    input.ambientTempC,
    input.humidityPct,
    crop.idealTempC,
    crop.q10Perishability,
    true
  );
  const spoilageCurve = buildSpoilageCurveRecursive(0, holdDays, ambRate, coldRate, transitLossPct);

  // 3. Real Historical Price Stats & Baseline-Gated ML (from priceStats.json — NO invented values!)
  const pairKey = `${input.cropId}__${district.id}`;
  const pairStat = PRICE_STATS.pairs[pairKey];
  const cropPool = PRICE_STATS.cropPool[input.cropId];
  const snapLocal = PRICE_STATS.snapshot2025[pairKey];

  const todayBasePrice =
    liveModalPriceKg && liveModalPriceKg > 0
      ? Math.round(liveModalPriceKg)
      : snapLocal?.priceKg
      ? Math.round(snapLocal.priceKg)
      : Math.max(1, Math.round(crop.basePriceKg * district.priceMultiplier));

  const bandFromData: PctBand =
    pairStat?.[horizonKey] ??
    cropPool?.[horizonKey] ??
    PRICE_STATS.globalFallback[horizonKey];

  const isDistrictBand = Boolean(pairStat?.[horizonKey]);
  const isCropPoolBand = !isDistrictBand && Boolean(cropPool?.[horizonKey]);

  const confidence: ConfidenceLevel = isDistrictBand
    ? bandFromData.n >= 100
      ? 'high'
      : bandFromData.n >= 20
      ? 'medium'
      : 'low'
    : isCropPoolBand && bandFromData.n >= 20
    ? 'medium'
    : 'low';

  const dataDate = pairStat?.dataDate ?? snapLocal?.date ?? cropPool?.dataDate ?? PRICE_STATS.snapshot2025Date;
  const priceSourceLabel =
    liveModalPriceKg && liveModalPriceKg > 0
      ? 'Live Agmarknet'
      : snapLocal
      ? `Agmarknet Snapshot (${snapLocal.date})`
      : 'Assumed Baseline';

  // Use ML forecast ONLY if Ridge beat "same as today" naive persistence for THIS exact horizon!
  const mlEval = horizonKey === 'd3' ? pairStat?.ml3 : pairStat?.ml7;
  const mlUsed = Boolean(mlEval && mlEval.beatsBaseline);
  const mlNote = mlEval
    ? mlUsed
      ? `ML used (${horizonKey === 'd3' ? '3d' : '7d'} MAE ₹${(mlEval.mlMaeQtl / 100).toFixed(2)}/kg < same-as-today ₹${(mlEval.naiveMaeQtl / 100).toFixed(2)}/kg).`
      : `ML skipped (${horizonKey === 'd3' ? '3d' : '7d'} MAE ₹${(mlEval.mlMaeQtl / 100).toFixed(2)}/kg ≥ same-as-today ₹${(mlEval.naiveMaeQtl / 100).toFixed(2)}/kg); using historical median.`
    : 'No time-tested ML model for this crop/district; using empirical historical percentiles.';

  const p10ChangePct = bandFromData.p10;
  const p50ChangePct = mlUsed ? mlEval!.predChangePct : bandFromData.p50;
  const p90ChangePct = bandFromData.p90;

  // Real past points ONLY (empty array if no real multi-day history exists — NEVER invent past prices!)
  const pastActual: PriceForecastPoint[] = pairStat?.recent
    ? pairStat.recent.slice(-4, -1).map((pt, i, arr) => ({
        dayOffset: -(arr.length - i),
        label: pt.date.slice(5),
        actual: pt.priceKg,
      }))
    : [];

  const futureFan = buildPriceFanRecursive(
    0,
    holdDays,
    todayBasePrice,
    p10ChangePct,
    p50ChangePct,
    p90ChangePct
  );
  const priceFan: PriceForecastPoint[] = [...pastActual, ...futureFan];

  const finalPoint = futureFan[futureFan.length - 1];
  const p10Future = finalPoint.p10 ?? todayBasePrice;
  const p50Future = finalPoint.p50 ?? todayBasePrice;
  const p90Future = finalPoint.p90 ?? todayBasePrice;

  // Demand trend ONLY when real multi-day data supports it
  const demandTrend: DemandTrend = pairStat?.trend ?? 'unknown';

  // 4. Scenario Engine (4 options — costs from AGRI_CONFIG)
  const localTransportCost = Math.round(totalKg * cCfg.localTransportPerKg.value + cCfg.localTransportFixed.value);
  const coldTransportCost = Math.round(totalKg * cCfg.coldTransportPerKg.value + cCfg.coldTransportFixed.value);
  const cityTransportCost = Math.round(
    totalKg * (district.cityMandiDistanceKm * cCfg.cityTransportPerKgKm.value) + cCfg.cityTransportFixed.value
  );
  const coldStorageCost = Math.round(totalKg * crop.coldStoreCostPerKgPerDay * holdDays);

  // Scenario A: Sell Today (Local Mandi)
  const todayLossPct = clamp(packingLossPct + transitLossPct * sCfg.sellTodayTransitShare.value, 1.5, 10);
  const todaySellableKg = Math.round(totalKg * (1 - todayLossPct / 100));
  const todayGross = Math.round(todaySellableKg * todayBasePrice);
  const todayExpectedNet = todayGross - localTransportCost;

  // Scenario B: Keep Outside (Ambient Storage for holdDays)
  const ambEndRemaining = spoilageCurve[spoilageCurve.length - 1].ambientPct;
  const ambTotalLossPct = clamp(100 - ambEndRemaining + packingLossPct, 3, 65);
  const ambSellableKg = Math.round(totalKg * (1 - ambTotalLossPct / 100));
  const gradePenalty =
    ambTotalLossPct > 18
      ? sCfg.gradePenaltyHighLoss.value
      : ambTotalLossPct > 10
      ? sCfg.gradePenaltyMedLoss.value
      : sCfg.gradePenaltyLowLoss.value;
  const ambNetExpected = Math.round(ambSellableKg * p50Future * gradePenalty) - localTransportCost;
  const ambNetP10 = Math.round(ambSellableKg * p10Future * gradePenalty) - localTransportCost;
  const ambNetP90 = Math.round(ambSellableKg * p90Future * gradePenalty) - localTransportCost;

  // Scenario C: Cold Store (offered ONLY if farmer has cold store access)
  const coldEndRemaining = spoilageCurve[spoilageCurve.length - 1].coldPct;
  const coldTotalLossPct = clamp(
    100 - coldEndRemaining + packingLossPct * sCfg.coldPackingFactor.value,
    1.5,
    18
  );
  const coldSellableKg = Math.round(totalKg * (1 - coldTotalLossPct / 100));
  const coldNetExpected = Math.round(coldSellableKg * p50Future) - coldStorageCost - coldTransportCost;
  const coldNetP10 = Math.round(coldSellableKg * p10Future) - coldStorageCost - coldTransportCost;
  const coldNetP90 = Math.round(coldSellableKg * p90Future) - coldStorageCost - coldTransportCost;

  // Scenario D: Another Market (REAL recorded cross-district snapshot ratio — NO fixed 1.32x!)
  const cityDistId = matchDistrictIdByCityName(district.cityMandiName);
  const snapCity = cityDistId ? PRICE_STATS.snapshot2025[`${input.cropId}__${cityDistId}`] : undefined;
  let cityPriceExpected = todayBasePrice;
  let cityPriceAvailable = false;
  let cityPriceSource = 'No recorded price for city market';

  if (snapCity && snapLocal && snapLocal.priceKg > 0) {
    const ratio = clamp(snapCity.priceKg / snapLocal.priceKg, AGRI_CONFIG.thresholds.cityMinSampleRatioClamps.value, 2.0);
    cityPriceExpected = Math.max(1, Math.round(todayBasePrice * ratio));
    cityPriceAvailable = true;
    cityPriceSource = `Agmarknet ${snapCity.date} (${snapCity.market})`;
  } else if (snapCity && !liveModalPriceKg) {
    cityPriceExpected = Math.round(snapCity.priceKg);
    cityPriceAvailable = true;
    cityPriceSource = `Agmarknet ${snapCity.date} (${snapCity.market})`;
  }

  const cityTotalLossPct = clamp(packingLossPct + transitLossPct * sCfg.cityTransitShare.value, 3, 42);
  const citySellableKg = Math.round(totalKg * (1 - cityTotalLossPct / 100));
  const cityNetExpected = Math.round(citySellableKg * cityPriceExpected) - cityTransportCost;
  const cityNetP10 = Math.round(citySellableKg * cityPriceExpected * (1 + bandFromData.p10 * 0.5)) - cityTransportCost;
  const cityNetP90 = Math.round(citySellableKg * cityPriceExpected * (1 + bandFromData.p90 * 0.5)) - cityTransportCost;

  const rawScenarios: Omit<ScenarioResult, 'deltaVsToday' | 'deltaPct' | 'recommended' | 'avoid'>[] = [
    {
      id: 'sell_today',
      title: { en: 'Sell Today (Local)', ta: 'இன்றே உள்ளூரில் விற்கவும்' },
      shortTag: { en: 'Instant Cash', ta: 'உடனடி பணம்' },
      expectedNet: todayExpectedNet,
      p10Net: todayExpectedNet,
      p90Net: todayExpectedNet,
      lossPct: Number(todayLossPct.toFixed(1)),
      lostCrates: Math.max(0, Math.round((totalKg - todaySellableKg) / crop.crateKg)),
      lostKg: totalKg - todaySellableKg,
      sellableKg: todaySellableKg,
      grossRevenue: todayGross,
      storageCost: 0,
      transportCost: localTransportCost,
      downsideRiskAmount: 0,
      available: true,
      priceUsedLabel: `₹${todayBasePrice}/kg (${priceSourceLabel})`,
      risk: 'low',
      reason: {
        en: `Sell now at ₹${todayBasePrice}/kg — avoids waiting & price-drop risk.`,
        ta: `₹${todayBasePrice}/கிலோ விலையில் உடனே விற்று அபாயத்தை தவிர்க்கலாம்.`,
      },
    },
    {
      id: 'store_ambient',
      title: { en: `Keep Outside ${holdDays}d`, ta: `${holdDays} நாள் வெளியில் வைக்கவும்` },
      shortTag: { en: 'Heat Risk', ta: 'வெயில் அபாயம்' },
      expectedNet: ambNetExpected,
      p10Net: ambNetP10,
      p90Net: ambNetP90,
      lossPct: Number(ambTotalLossPct.toFixed(1)),
      lostCrates: Math.round((totalKg - ambSellableKg) / crop.crateKg),
      lostKg: totalKg - ambSellableKg,
      sellableKg: ambSellableKg,
      grossRevenue: Math.round(ambSellableKg * p50Future * gradePenalty),
      storageCost: 0,
      transportCost: localTransportCost,
      downsideRiskAmount: ambNetP10 - todayExpectedNet,
      available: true,
      priceUsedLabel: `₹${p50Future}/kg (range ₹${p10Future}–₹${p90Future})`,
      risk: riskFromLoss(ambTotalLossPct),
      reason: {
        en: `At ${input.ambientTempC}°C, spoilage takes ~${totalKg - ambSellableKg} kg (${Math.round(ambTotalLossPct)}%). If price drops to ₹${p10Future}/kg, net is ${formatINR(ambNetP10)}.`,
        ta: `${input.ambientTempC}°C வெப்பத்தில் ~${totalKg - ambSellableKg} கிலோ (${Math.round(ambTotalLossPct)}%) கெடும். விலை ₹${p10Future}/கிலோ ஆனால் ${formatINR(ambNetP10)}.`,
      },
    },
    {
      id: 'cold_store',
      title: { en: `Cold Store ${holdDays}d`, ta: `குளிர் சேமிப்பு (${holdDays} நாள்)` },
      shortTag: { en: input.hasColdStoreAccess ? 'Cold Safe' : 'No Access', ta: input.hasColdStoreAccess ? 'குளிர் பாதுகாப்பு' : 'கிடைக்கவில்லை' },
      expectedNet: coldNetExpected,
      p10Net: coldNetP10,
      p90Net: coldNetP90,
      lossPct: Number(coldTotalLossPct.toFixed(1)),
      lostCrates: Math.round((totalKg - coldSellableKg) / crop.crateKg),
      lostKg: totalKg - coldSellableKg,
      sellableKg: coldSellableKg,
      grossRevenue: Math.round(coldSellableKg * p50Future),
      storageCost: coldStorageCost,
      transportCost: coldTransportCost,
      downsideRiskAmount: coldNetP10 - todayExpectedNet,
      available: input.hasColdStoreAccess,
      priceUsedLabel: `₹${p50Future}/kg (range ₹${p10Future}–₹${p90Future})`,
      risk: coldNetP10 < todayExpectedNet * 0.9 ? 'medium' : 'low',
      reason: {
        en: !input.hasColdStoreAccess
          ? 'Not available — turn on cold storage access if you can book a room.'
          : coldNetExpected > todayExpectedNet
          ? `Keeps produce fresh at ${crop.idealTempC}°C; extra gain covers ${formatINR(coldStorageCost)} storage cost.`
          : `Storage cost (${formatINR(coldStorageCost)}) + spoilage is more than expected extra price.`,
        ta: !input.hasColdStoreAccess
          ? 'குளிர் சேமிப்பு வசதி இல்லை.'
          : coldNetExpected > todayExpectedNet
          ? `${crop.idealTempC}°C குளிரில் புதியதாக இருக்கும்; ${formatINR(coldStorageCost)} செலவு போக கூடுதல் லாபம்.`
          : `சேமிப்பு செலவு (${formatINR(coldStorageCost)}) எதிர்பார்க்கும் விலை உயர்வை விட அதிகம்.`,
      },
    },
    {
      id: 'ship_city',
      title: {
        en: `Take to ${district.cityMandiName.split(' ')[0]}`,
        ta: `${district.cityMandiName.split(' ')[0]} சந்தைக்கு கொண்டு செல்`,
      },
      shortTag: {
        en: cityPriceAvailable ? `${district.cityMandiDistanceKm} km` : 'No Data',
        ta: cityPriceAvailable ? `${district.cityMandiDistanceKm} கி.மீ` : 'தரவு இல்லை',
      },
      expectedNet: cityNetExpected,
      p10Net: cityNetP10,
      p90Net: cityNetP90,
      lossPct: Number(cityTotalLossPct.toFixed(1)),
      lostCrates: Math.round((totalKg - citySellableKg) / crop.crateKg),
      lostKg: totalKg - citySellableKg,
      sellableKg: citySellableKg,
      grossRevenue: Math.round(citySellableKg * cityPriceExpected),
      storageCost: 0,
      transportCost: cityTransportCost,
      downsideRiskAmount: cityNetP10 - todayExpectedNet,
      available: cityPriceAvailable,
      priceUsedLabel: cityPriceAvailable
        ? `₹${cityPriceExpected}/kg (${cityPriceSource})`
        : `No recorded price (neutral ₹${cityPriceExpected}/kg)`,
      risk: riskFromLoss(cityTotalLossPct),
      reason: {
        en: cityPriceAvailable
          ? `Recorded rate ₹${cityPriceExpected}/kg minus ${formatINR(cityTransportCost)} freight & ~${Math.round(cityTotalLossPct)}% transit loss.`
          : `No recorded price for ${district.cityMandiName.split(' ')[0]}; freight ${formatINR(cityTransportCost)} reduces payout.`,
        ta: cityPriceAvailable
          ? `பதிவான விலை ₹${cityPriceExpected}/கிலோ — போக்குவரத்து ${formatINR(cityTransportCost)} & ~${Math.round(cityTotalLossPct)}% இழப்பு போக.`
          : `${district.cityMandiName.split(' ')[0]} விலை தரவு இல்லை; போக்குவரத்து ${formatINR(cityTransportCost)} செலவாகும்.`,
      },
    },
  ];

  // Rule 4 & 5:
  // - Only offer cold_store if farmer has access
  // - Only offer ship_city as a winner if real cross-district price data exists
  // - Recommend storage ONLY if expectedNet strictly beats sell_today net!
  const eligiblePool = rawScenarios.filter((s) => {
    if (!s.available) return false;
    if (s.id === 'cold_store' || s.id === 'store_ambient') {
      return s.expectedNet > todayExpectedNet;
    }
    return true;
  });
  const winnerRaw = [...eligiblePool].sort((a, b) => b.expectedNet - a.expectedNet)[0] ?? rawScenarios[0];
  const worstRaw = [...rawScenarios.filter((s) => s.available)].sort((a, b) => a.expectedNet - b.expectedNet)[0] ?? rawScenarios[0];

  const scenarios: ScenarioResult[] = rawScenarios.map((s) => {
    const delta = s.expectedNet - todayExpectedNet;
    const deltaPct = todayExpectedNet > 0 ? Math.round((delta / todayExpectedNet) * 100) : 0;
    return {
      ...s,
      deltaVsToday: delta,
      deltaPct,
      recommended: s.id === winnerRaw.id,
      avoid: s.available && s.id === worstRaw.id && s.id !== winnerRaw.id && s.expectedNet < todayExpectedNet,
    };
  });

  const winner = scenarios.find((s) => s.id === winnerRaw.id)!;
  const todayScenario = scenarios.find((s) => s.id === 'sell_today')!;
  const worstScenario = scenarios.find((s) => s.id === worstRaw.id)!;

  // 5. Supply-Chain Bottlenecks & Weakest Point (Storage vs Transport; Price Risk separately!)
  const storageStageLoss = Number(Math.max(0, 100 - ambEndRemaining).toFixed(1));
  const weakestPoint: 'storage' | 'transport' =
    transitLossPct >= storageStageLoss ? 'transport' : 'storage';
  const priceRiskPct = Math.round(Math.abs(Math.min(0, bandFromData.p10)) * 100);
  const priceRiskLevel = riskFromPriceDrop(priceRiskPct);

  const bottlenecks: BottleneckStage[] = [
    {
      id: 'packing',
      label: { en: 'Packing', ta: 'பேக்கிங்' },
      detail: { en: 'Handling bruise loss (assumed)', ta: 'பேக்கிங் சேதம் (மதிப்பீடு)' },
      lossPct: packingLossPct,
      risk: 'low',
    },
    {
      id: 'transit',
      label: { en: 'Transport', ta: 'போக்குவரத்து' },
      detail: {
        en: `${input.transportDelayHours}h delay`,
        ta: `${input.transportDelayHours} மணி தாமதம்`,
      },
      lossPct: transitLossPct,
      risk: riskFromLoss(transitLossPct),
    },
    {
      id: 'storage',
      label: { en: 'Storage', ta: 'சேமிப்பு' },
      detail: {
        en: `${input.ambientTempC}°C vs ${crop.idealTempC}°C ideal`,
        ta: `${input.ambientTempC}°C vs ${crop.idealTempC}°C`,
      },
      lossPct: storageStageLoss,
      risk: riskFromLoss(storageStageLoss),
    },
    {
      id: 'market',
      label: { en: 'Price Risk', ta: 'விலை அபாயம்' },
      detail: {
        en: `Worst drop -${priceRiskPct}% (p10)`,
        ta: `அதிகபட்ச சரிவு -${priceRiskPct}%`,
      },
      lossPct: priceRiskPct,
      risk: priceRiskLevel,
    },
  ];

  const topBottleneck =
    weakestPoint === 'transport'
      ? bottlenecks.find((b) => b.id === 'transit')!
      : bottlenecks.find((b) => b.id === 'storage')!;

  // 6. Buyer Matches (using non-deceptive labels — no hardcoded "verified" claim!)
  const buyerMatches: BuyerMatch[] = marketNodes
    .filter((n) => n.type !== 'cold_storage' && n.cropsAccepted.includes(input.cropId))
    .map((node) => {
      const price = node.pricePerKg ?? todayBasePrice;
      const distCost = Math.round(
        totalKg * (node.distanceKm * cCfg.buyerTransportPerKgKm.value) + cCfg.buyerTransportFixed.value
      );
      const tLossPct = Number(
        clamp(node.travelHours * 0.85 * crop.q10Perishability + (node.distanceKm > 50 ? transitLossPct * 0.45 : 0), 1.5, 28).toFixed(1)
      );
      const sellable = Math.round(totalKg * (1 - tLossPct / 100));
      const net = Math.round(sellable * price) - distCost;
      const trust = analyzeBuyerTrust(node, todayBasePrice);

      const profitScore = clamp(((net - todayExpectedNet * 0.7) / Math.max(1, todayExpectedNet * 0.65)) * 45, 5, 48);
      const freshnessScore = clamp(25 - tLossPct * 1.1, 2, 25);
      const trustScore = node.rating * 3.4 + (node.verified ? 5 : 0) + (node.pickupReady ? 5 : 0);
      const rawScore = Math.round(clamp(profitScore + freshnessScore + trustScore, 35, 98));
      const score = trust.verdict === 'suspicious' ? Math.min(28, rawScore) : rawScore;

      return {
        node,
        score,
        netPayout: net,
        transportCost: distCost,
        transitLossPct: tLossPct,
        trust,
        tag:
          trust.verdict === 'suspicious'
            ? { en: 'Demo: Flagged', ta: 'Demo: எச்சரிக்கை' }
            : node.type === 'fpo'
            ? { en: 'Demo: FPO', ta: 'Demo: FPO' }
            : { en: 'Demo: Buyer', ta: 'Demo: வாங்குபவர்' },
        reason:
          trust.verdict === 'suspicious'
            ? {
                en: 'Demo sample flagged for unusually high offer & no KYC.',
                ta: 'சந்தேகத்திற்குரிய மாதிரி வாங்குபவர்.',
              }
            : {
                en: `Demo rate ₹${price}/kg • ${node.distanceKm} km • ${tLossPct}% loss.`,
                ta: `Demo ₹${price}/கிலோ • ${node.distanceKm} கி.மீ • ${tLossPct}% இழப்பு.`,
              },
      };
    })
    .sort((a, b) => {
      const rank = { real: 0, caution: 1, suspicious: 2 };
      if (rank[a.trust.verdict] !== rank[b.trust.verdict]) {
        return rank[a.trust.verdict] - rank[b.trust.verdict];
      }
      return b.netPayout - a.netPayout;
    });

  // 7. Rule 6: Exact 4-way Headline (NEVER says "Sell today" when winner is "Keep Outside"!)
  const extraGain = winner.expectedNet - todayScenario.expectedNet;
  let headlineEn = '';
  let headlineTa = '';

  if (winner.id === 'cold_store') {
    headlineEn = `Cold store ${holdDays} days for ~${formatINR(winner.expectedNet)} (${extraGain >= 0 ? '+' : ''}${formatINR(extraGain)} vs today).`;
    headlineTa = `${holdDays} நாள் குளிர் சேமிப்பில் வைத்தால் ~${formatINR(winner.expectedNet)} (+${formatINR(extraGain)}).`;
  } else if (winner.id === 'store_ambient') {
    const fallNoteEn = winner.downsideRiskAmount < 0 ? ` If price falls: ${formatINR(winner.p10Net)}.` : '';
    const fallNoteTa = winner.downsideRiskAmount < 0 ? ` விலை குறைந்தால்: ${formatINR(winner.p10Net)}.` : '';
    headlineEn = `Keep outside ${holdDays} days for ~${formatINR(winner.expectedNet)} (+${formatINR(extraGain)} vs today).${fallNoteEn}`;
    headlineTa = `${holdDays} நாள் வெளியில் வைத்தால் ~${formatINR(winner.expectedNet)} (+${formatINR(extraGain)}).${fallNoteTa}`;
  } else if (winner.id === 'ship_city') {
    headlineEn = `Take to ${district.cityMandiName.split(' ')[0]} for ~${formatINR(winner.expectedNet)} (+${formatINR(extraGain)} vs local).`;
    headlineTa = `${district.cityMandiName.split(' ')[0]} சந்தைக்கு கொண்டு சென்றால் ~${formatINR(winner.expectedNet)} (+${formatINR(extraGain)}).`;
  } else {
    headlineEn = `Sell today locally for ~${formatINR(winner.expectedNet)} — extra storage gain does not beat loss & cost.`;
    headlineTa = `இன்றே உள்ளூரில் விற்கவும் (~${formatINR(winner.expectedNet)}) — சேமித்தால் செலவு & இழப்பு அதிகம்.`;
  }

  const voiceEn = `${headlineEn} Weakest point is ${topBottleneck.label.en} (${topBottleneck.lossPct}%). Price risk is ${priceRiskLevel} (worst drop ${priceRiskPct}%).`;
  const voiceTa = `${headlineTa} பலவீனமான இடம் ${topBottleneck.label.ta} (${topBottleneck.lossPct}%). விலை அபாயம் ${priceRiskLevel === 'high' ? 'அதிகம்' : priceRiskLevel === 'medium' ? 'நடுத்தரம்' : 'குறைவு'}.`;

  const whatsappText = [
    `AgriSense AI — ${crop.name.en} (${district.name})`,
    `Qty: ${totalKg} kg | Today: ₹${todayBasePrice}/kg (${priceSourceLabel})`,
    `Best: ${winner.title.en} (~${formatINR(winner.expectedNet)})`,
    `Range: ${formatINR(winner.p10Net)} – ${formatINR(winner.p90Net)}`,
    `Weakest: ${topBottleneck.label.en} (${topBottleneck.lossPct}%) | Price risk: ${priceRiskLevel}`,
  ].join('\n');

  return {
    totalKg,
    spoilageCurve,
    priceFan,
    bottlenecks,
    topBottleneck,
    weakestPoint,
    priceRiskLevel,
    priceRiskPct,
    scenarios,
    winner,
    todayScenario,
    worstScenario,
    buyerMatches,
    headlineAdvice: { en: headlineEn, ta: headlineTa },
    voiceScript: { en: voiceEn, ta: voiceTa },
    whatsappText,
    confidence,
    dataDate,
    priceSourceLabel,
    mlUsed,
    mlNote,
    demandTrend,
    arrivalsAvailable: PRICE_STATS.arrivalsAvailable,
    cityPriceSource,
    todayRateKg: todayBasePrice,
    sampleCount: bandFromData.n,
  };
}
