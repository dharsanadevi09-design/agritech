import {
  BottleneckStage,
  BuyerMatch,
  DistrictInfo,
  ForecastOutput,
  HarvestInput,
  MarketNode,
  PriceForecastPoint,
  RiskLevel,
  ScenarioResult,
  SpoilagePoint,
} from '../types';
import { CROPS } from '../data/agriData';
import { analyzeBuyerTrust } from './aiSecurity';

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function formatINR(num: number): string {
  return '₹' + Math.round(num).toLocaleString('en-IN');
}

function riskFromLoss(lossPct: number): RiskLevel {
  if (lossPct >= 14) return 'high';
  if (lossPct >= 7) return 'medium';
  return 'low';
}

/**
 * Computes biological Q10-inspired post-harvest spoilage decay
 * factoring ambient temperature, humidity, and crop perishability.
 */
function dailyDecayRate(
  tempC: number,
  humidityPct: number,
  idealTempC: number,
  q10Perishability: number,
  isCold: boolean
): number {
  const effectiveTemp = isCold ? idealTempC + 1.5 : tempC;
  const tempExcess = Math.max(0, effectiveTemp - idealTempC);
  const thermalFactor = Math.pow(1.062, tempExcess); // accelerates strongly above ideal temp
  const humidityStress =
    humidityPct > 78 ? 1.18 : humidityPct < 45 ? 1.12 : 1.0;

  if (isCold) {
    return clamp(0.0045 * q10Perishability * (humidityStress * 0.95), 0.0025, 0.02);
  }
  return clamp(0.0115 * q10Perishability * thermalFactor * humidityStress, 0.008, 0.14);
}

/**
 * TEXTBOOK LINEAR RECURSION #1:
 * Recursively computes the post-harvest spoilage decay curve day-by-day (Day 0 → maxDays).
 * Each call processes one day and makes exactly ONE recursive call for (day + 1).
 */
export function buildSpoilageCurveRecursive(
  day: number,
  maxDays: number,
  ambRate: number,
  coldRate: number,
  transitLossPct: number,
  acc: SpoilagePoint[] = []
): SpoilagePoint[] {
  // Base case: stop once we pass maxDays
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

  // Linear recursive step: exactly one call advancing day -> day + 1
  return buildSpoilageCurveRecursive(day + 1, maxDays, ambRate, coldRate, transitLossPct, acc);
}

/**
 * TEXTBOOK LINEAR RECURSION #2:
 * Recursively generates the P10 / P50 / P90 price-risk forecast points (Day 0 → maxDays).
 */
export function buildPriceFanRecursive(
  day: number,
  maxDays: number,
  todayBasePrice: number,
  reboundSlope: number,
  priceVolatility: number,
  acc: PriceForecastPoint[] = []
): PriceForecastPoint[] {
  // Base case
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
    const expectedMult = Math.max(0.76, 1 + reboundSlope * day);
    const p50 = Number((todayBasePrice * expectedMult).toFixed(1));
    const spread = priceVolatility * Math.sqrt(day / 6.5) * todayBasePrice;
    const p10 = Number(Math.max(todayBasePrice * 0.62, p50 - spread * 0.92).toFixed(1));
    const p90 = Number((p50 + spread * 1.05).toFixed(1));
    acc.push({ dayOffset: day, label: `+${day}d`, p10, p50, p90 });
  }

  // Linear recursive step
  return buildPriceFanRecursive(day + 1, maxDays, todayBasePrice, reboundSlope, priceVolatility, acc);
}

/**
 * TEXTBOOK LINEAR RECURSION #3:
 * Recursively sums total season savings (₹) from the farmer's harvest history list.
 */
export function calculateTotalSavedRecursive(
  items: { savedAmount: number }[],
  index = 0
): number {
  // Base case: end of array
  if (index >= items.length) return 0;
  // Linear recursive step: current item + sum of remaining items
  return items[index].savedAmount + calculateTotalSavedRecursive(items, index + 1);
}

export function runAgriSenseForecast(
  input: HarvestInput,
  district: DistrictInfo,
  marketNodes: MarketNode[],
  liveModalPriceKg?: number | null
): ForecastOutput {
  const crop = CROPS[input.cropId];
  const totalKg = Math.round(input.crates * crop.crateKg);
  const holdDays = clamp(input.storageDays, 3, 10);

  // 1. Packing & Transit loss (baseline realistic supply-chain losses)
  const packingLossPct = 2.0;
  const heatMultiplier = input.ambientTempC >= 34 ? 1.38 : input.ambientTempC >= 30 ? 1.18 : 1.0;
  const rawTransitLossPct = clamp(
    input.transportDelayHours * 0.65 * crop.q10Perishability * heatMultiplier,
    0.8,
    38
  );
  const transitLossPct = Number(rawTransitLossPct.toFixed(1));

  // 2. Spoilage Decay Curve via Linear Recursion (Day 0..holdDays)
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

  // 3. Price-Risk Fan Chart via Linear Recursion (Past 3 days + Next holdDays forecast with P10/P50/P90)
  // Always prefer verified live Agmarknet price for THIS exact crop & district when available!
  const todayBasePrice =
    liveModalPriceKg && liveModalPriceKg > 0
      ? Math.round(liveModalPriceKg)
      : Math.round(crop.basePriceKg * district.priceMultiplier);
  // Arrival surge pushes price down; shortage pushes price up
  const arrivalEffect = -((input.arrivalSurgePct - 6) / 100) * 0.55;
  // When arrival pressure eases after harvest week, prices typically rebound
  const reboundSlope = 0.042 + Math.max(0, -district.arrivalPressure * 0.08) + arrivalEffect * 0.28;

  const pastActual: PriceForecastPoint[] = [
    { dayOffset: -3, label: '-3d', actual: Number((todayBasePrice * 1.11).toFixed(1)) },
    { dayOffset: -2, label: '-2d', actual: Number((todayBasePrice * 1.07).toFixed(1)) },
    { dayOffset: -1, label: '-1d', actual: Number((todayBasePrice * 1.03).toFixed(1)) },
  ];
  const futureFan = buildPriceFanRecursive(0, holdDays, todayBasePrice, reboundSlope, crop.priceVolatility);
  const priceFan: PriceForecastPoint[] = [...pastActual, ...futureFan];

  const finalPoint = futureFan[futureFan.length - 1];
  const p50Future = finalPoint.p50 ?? todayBasePrice;
  const p10Future = finalPoint.p10 ?? todayBasePrice;
  const p90Future = finalPoint.p90 ?? todayBasePrice;

  // 4. Scenario Engine (4 core decision options)
  const localTransportCost = Math.round(totalKg * 0.35 + 320);
  const coldTransportCost = Math.round(totalKg * 0.42 + 380);
  const cityTransportCost = Math.round(
    totalKg * (district.cityMandiDistanceKm * 0.016) + 950
  );
  const coldStorageCost = Math.round(
    totalKg * crop.coldStoreCostPerKgPerDay * holdDays
  );

  // Scenario A: Sell Today (Local Mandi)
  const todayLossPct = clamp(packingLossPct + transitLossPct * 0.14, 1.5, 10);
  const todaySellableKg = Math.round(totalKg * (1 - todayLossPct / 100));
  const todayGross = Math.round(todaySellableKg * todayBasePrice);
  const todayExpectedNet = todayGross - localTransportCost;

  // Scenario B: Store Ambient for holdDays (risky in heat!)
  const ambEndRemaining = spoilageCurve[spoilageCurve.length - 1].ambientPct;
  const ambTotalLossPct = clamp(100 - ambEndRemaining + packingLossPct, 4, 65);
  const ambSellableKg = Math.round(totalKg * (1 - ambTotalLossPct / 100));
  // Quality downgrade penalty if heat loss > 15%
  const gradePenalty = ambTotalLossPct > 18 ? 0.78 : ambTotalLossPct > 10 ? 0.88 : 0.95;
  const ambNetExpected = Math.round(ambSellableKg * p50Future * gradePenalty) - localTransportCost;
  const ambNetP10 = Math.round(ambSellableKg * p10Future * (gradePenalty * 0.92)) - localTransportCost;
  const ambNetP90 = Math.round(ambSellableKg * p90Future * gradePenalty) - localTransportCost;

  // Scenario C: Cold Store for holdDays
  const coldEndRemaining = spoilageCurve[spoilageCurve.length - 1].coldPct;
  const coldTotalLossPct = clamp(100 - coldEndRemaining + packingLossPct * 0.65, 2, 18);
  const coldSellableKg = Math.round(totalKg * (1 - coldTotalLossPct / 100));
  const coldNetExpected =
    Math.round(coldSellableKg * p50Future) - coldStorageCost - coldTransportCost;
  const coldNetP10 = Math.round(coldSellableKg * p10Future) - coldStorageCost - coldTransportCost;
  const coldNetP90 = Math.round(coldSellableKg * p90Future) - coldStorageCost - coldTransportCost;

  // Scenario D: Ship to Nearby City Mandi (immediate higher rate, transit delay sensitive!)
  const cityPriceExpected = Math.round(todayBasePrice * 1.32 * (1 - Math.max(0, input.arrivalSurgePct) / 260));
  const cityTotalLossPct = clamp(packingLossPct + transitLossPct * 0.82, 3, 42);
  const citySellableKg = Math.round(totalKg * (1 - cityTotalLossPct / 100));
  const cityNetExpected = Math.round(citySellableKg * cityPriceExpected) - cityTransportCost;
  const cityNetP10 = Math.round(citySellableKg * cityPriceExpected * 0.86) - cityTransportCost;
  const cityNetP90 = Math.round(citySellableKg * cityPriceExpected * 1.12) - cityTransportCost;

  const rawScenarios: Omit<ScenarioResult, 'deltaVsToday' | 'deltaPct' | 'recommended' | 'avoid'>[] = [
    {
      id: 'sell_today',
      title: { en: 'Sell Today (Local)', ta: 'இன்றே உள்ளூரில் விற்கவும்' },
      shortTag: { en: 'Instant Cash', ta: 'உடனடி பணம்' },
      expectedNet: todayExpectedNet,
      p10Net: Math.round(todayExpectedNet * 0.96),
      p90Net: Math.round(todayExpectedNet * 1.04),
      lossPct: Number(todayLossPct.toFixed(1)),
      lostCrates: Math.max(1, Math.round((totalKg - todaySellableKg) / crop.crateKg)),
      lostKg: totalKg - todaySellableKg,
      sellableKg: todaySellableKg,
      grossRevenue: todayGross,
      storageCost: 0,
      transportCost: localTransportCost,
      risk: 'low',
      reason: {
        en: 'Zero waiting risk, but lower current mandi rate.',
        ta: 'அழுகல் அபாயம் இல்லை, ஆனால் இன்றைய விலை குறைவு.',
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
      risk: riskFromLoss(ambTotalLossPct),
      reason: {
        en: `At ${input.ambientTempC}°C, spoilage eats ~${Math.round(ambTotalLossPct)}% of your crop & drops quality grade.`,
        ta: `${input.ambientTempC}°C வெப்பத்தில் ~${Math.round(ambTotalLossPct)}% பயிர் அழுகி, தரமும் குறையும்.`,
      },
    },
    {
      id: 'cold_store',
      title: { en: `Cold Store ${holdDays}d`, ta: `குளிர் சேமிப்பு (${holdDays} நாள்)` },
      shortTag: { en: 'Best Value', ta: 'அதிக லாபம்' },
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
      risk: coldNetP10 < todayExpectedNet * 0.88 ? 'medium' : 'low',
      reason: {
        en: `Protects freshness at ${crop.idealTempC}°C until prices rebound to ~₹${p50Future}/kg.`,
        ta: `${crop.idealTempC}°C குளிரில் புதியதாக வைத்து ~₹${p50Future}/கிலோ விலையில் விற்கலாம்.`,
      },
    },
    {
      id: 'ship_city',
      title: { en: `Ship to ${district.cityMandiName.split(' ')[0]}`, ta: `${district.cityMandiName.split(' ')[0]} மண்டிக்கு அனுப்புக` },
      shortTag: { en: 'High Demand', ta: 'அதிக தேவை' },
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
      risk: riskFromLoss(cityTotalLossPct),
      reason: {
        en: `Stronger city demand (~₹${cityPriceExpected}/kg), watch ${input.transportDelayHours}h transit delay.`,
        ta: `நகர மண்டியில் நல்ல விலை (~₹${cityPriceExpected}/கிலோ), ${input.transportDelayHours} மணி தாமதத்தை கவனியுங்கள்.`,
      },
    },
  ];

  // If farmer has no cold store access, still display it so they see potential gain vs booking
  const eligiblePool = input.hasColdStoreAccess
    ? rawScenarios
    : rawScenarios.filter((s) => s.id !== 'cold_store');
  const winnerRaw = [...eligiblePool].sort((a, b) => b.expectedNet - a.expectedNet)[0];
  const worstRaw = [...rawScenarios].sort((a, b) => a.expectedNet - b.expectedNet)[0];

  const scenarios: ScenarioResult[] = rawScenarios.map((s) => {
    const delta = s.expectedNet - todayExpectedNet;
    const deltaPct = todayExpectedNet > 0 ? Math.round((delta / todayExpectedNet) * 100) : 0;
    return {
      ...s,
      deltaVsToday: delta,
      deltaPct,
      recommended: s.id === winnerRaw.id,
      avoid: s.id === worstRaw.id && s.id !== winnerRaw.id && s.expectedNet < todayExpectedNet,
    };
  });

  const winner = scenarios.find((s) => s.id === winnerRaw.id)!;
  const todayScenario = scenarios.find((s) => s.id === 'sell_today')!;
  const worstScenario = scenarios.find((s) => s.id === worstRaw.id)!;

  // 5. Bottleneck Stage Breakdown
  const storageStageLoss = Number(Math.max(0, 100 - ambEndRemaining).toFixed(1));
  const priceRiskScore = clamp(Math.round(Math.abs(input.arrivalSurgePct) * 0.7 + crop.priceVolatility * 28), 4, 30);

  const bottlenecks: BottleneckStage[] = [
    {
      id: 'harvest',
      label: { en: 'Harvest', ta: 'அறுவடை' },
      detail: { en: `${input.crates} ${crop.unitLabel.en} fresh`, ta: `${input.crates} ${crop.unitLabel.ta} புதிதாக` },
      lossPct: 0,
      risk: 'low',
    },
    {
      id: 'packing',
      label: { en: 'Packing', ta: 'பேக்கிங்' },
      detail: { en: 'Minor crate bruising', ta: 'லேசான சேதம்' },
      lossPct: packingLossPct,
      risk: 'low',
    },
    {
      id: 'transit',
      label: { en: 'Transit', ta: 'போக்குவரத்து' },
      detail: {
        en: `${input.transportDelayHours}h delay • open truck`,
        ta: `${input.transportDelayHours} மணி தாமதம்`,
      },
      lossPct: transitLossPct,
      risk: riskFromLoss(transitLossPct),
    },
    {
      id: 'storage',
      label: { en: 'Storage', ta: 'சேமிப்பு' },
      detail: {
        en: `${input.ambientTempC}°C ambient vs ${crop.idealTempC}°C cold`,
        ta: `${input.ambientTempC}°C வெப்பம் vs ${crop.idealTempC}°C குளிர்`,
      },
      lossPct: storageStageLoss,
      risk: riskFromLoss(storageStageLoss),
    },
    {
      id: 'market',
      label: { en: 'Mandi Price', ta: 'மண்டி விலை' },
      detail: {
        en: input.arrivalSurgePct > 10 ? `+${input.arrivalSurgePct}% arrival rush` : 'Stable arrivals',
        ta: input.arrivalSurgePct > 10 ? `+${input.arrivalSurgePct}% அதிக வரத்து` : 'நிலையான வரத்து',
      },
      lossPct: priceRiskScore,
      risk: input.arrivalSurgePct >= 18 ? 'high' : input.arrivalSurgePct >= 8 ? 'medium' : 'low',
    },
  ];

  const topBottleneck = [...bottlenecks]
    .filter((b) => b.id !== 'harvest')
    .sort((a, b) => b.lossPct - a.lossPct)[0];

  // 6. Buyer–Seller Matching Score Engine + AI Fraud/Trust Security Shield
  const buyerMatches: BuyerMatch[] = marketNodes
    .filter((n) => n.type !== 'cold_storage' && n.cropsAccepted.includes(input.cropId))
    .map((node) => {
      const price = node.pricePerKg ?? todayBasePrice;
      const distCost = Math.round(totalKg * (node.distanceKm * 0.015) + 280);
      const tLossPct = Number(
        clamp(node.travelHours * 0.85 * crop.q10Perishability + (node.distanceKm > 50 ? transitLossPct * 0.45 : 0), 1.5, 28).toFixed(1)
      );
      const sellable = Math.round(totalKg * (1 - tLossPct / 100));
      const net = Math.round(sellable * price) - distCost;
      const trust = analyzeBuyerTrust(node, todayBasePrice);

      const profitScore = clamp(((net - todayExpectedNet * 0.7) / (todayExpectedNet * 0.65)) * 45, 5, 48);
      const freshnessScore = clamp(25 - tLossPct * 1.1, 2, 25);
      const trustScore = node.rating * 3.4 + (node.verified ? 5 : 0) + (node.pickupReady ? 5 : 0);
      const rawScore = Math.round(clamp(profitScore + freshnessScore + trustScore, 35, 98));
      // Penalize suspicious/fake buyers so AI never recommends a scammer as #1!
      const score = trust.verdict === 'suspicious' ? Math.min(28, rawScore) : rawScore;

      const isUrgentMatch = Boolean(node.pickupReady && node.distanceKm <= 25 && trust.verdict === 'real');
      return {
        node,
        score,
        netPayout: net,
        transportCost: distCost,
        transitLossPct: tLossPct,
        trust,
        tag:
          trust.verdict === 'suspicious'
            ? { en: 'Scam Alert', ta: 'மோசடி எச்சரிக்கை' }
            : isUrgentMatch
            ? { en: 'Fast Pickup', ta: 'விரைவு பிக்கப்' }
            : node.type === 'fpo'
            ? { en: 'FPO Trusted', ta: 'FPO நம்பகமானது' }
            : { en: 'Top Rate', ta: 'அதிக விலை' },
        reason:
          trust.verdict === 'suspicious'
            ? {
                en: 'High fake-buyer risk detected — abnormally inflated offer & unverified KYC.',
                ta: 'சந்தேகத்திற்குரிய போலி வாங்குபவர் — அதிக விலை ஆசை & KYC இல்லை.',
              }
            : isUrgentMatch
            ? {
                en: `${node.distanceKm} km away • ready pickup keeps spoilage low (${tLossPct}%).`,
                ta: `${node.distanceKm} கி.மீ • உடனடி பிக்கப், அழுகல் மிகக் குறைவு (${tLossPct}%).`,
              }
            : {
                en: `Offers ₹${price}/kg • net after ${node.distanceKm} km transport & ${tLossPct}% loss.`,
                ta: `₹${price}/கிலோ • ${node.distanceKm} கி.மீ போக்குவரத்து & ${tLossPct}% இழப்பு போக நிகரம்.`,
              },
      };
    })
    .sort((a, b) => {
      // Always rank verified real buyers above suspicious/unverified buyers
      const rank = { real: 0, caution: 1, suspicious: 2 };
      if (rank[a.trust.verdict] !== rank[b.trust.verdict]) {
        return rank[a.trust.verdict] - rank[b.trust.verdict];
      }
      return b.netPayout - a.netPayout;
    });

  // 7. Bilingual Plain-Language Headline & Voice Script
  const extraGain = winner.expectedNet - todayScenario.expectedNet;
  const headlineEn =
    winner.id === 'cold_store'
      ? `Don't sell in heat today! Cold store ${holdDays} days for ~${formatINR(winner.expectedNet)} (${extraGain >= 0 ? '+' : ''}${formatINR(extraGain)} extra).`
      : winner.id === 'ship_city'
      ? `Ship to ${district.cityMandiName.split(' ')[0]} today for ~${formatINR(winner.expectedNet)} (${extraGain >= 0 ? '+' : ''}${formatINR(extraGain)} extra).`
      : `Sell today locally for safe ${formatINR(winner.expectedNet)} cash — holding increases spoilage risk.`;

  const headlineTa =
    winner.id === 'cold_store'
      ? `இன்று வெயிலில் விற்காதீர்கள்! ${holdDays} நாள் குளிர் சேமிப்பில் வைத்தால் ~${formatINR(winner.expectedNet)} (+${formatINR(extraGain)} கூடுதல் லாபம்).`
      : winner.id === 'ship_city'
      ? `${district.cityMandiName.split(' ')[0]} மண்டிக்கு அனுப்பினால் ~${formatINR(winner.expectedNet)} (+${formatINR(extraGain)} கூடுதல் லாபம்).`
      : `இன்றே உள்ளூரில் விற்று ${formatINR(winner.expectedNet)} பாதுகாப்பாகப் பெறுங்கள்.`;

  const voiceEn = `${headlineEn} Biggest risk right now is ${topBottleneck.label.en} at ${topBottleneck.lossPct} percent. Expected profit ranges from ${formatINR(winner.p10Net)} to ${formatINR(winner.p90Net)}.`;
  const voiceTa = `${headlineTa} இப்போது அதிக அபாயம் ${topBottleneck.label.ta} — ${topBottleneck.lossPct} சதவீதம். கிடைக்கும் லாபம் ${formatINR(winner.p10Net)} முதல் ${formatINR(winner.p90Net)} வரை இருக்கலாம்.`;

  const whatsappText = [
    `🌾 *AgriSense AI — ${crop.name.en} Plan*`,
    `📍 ${district.name} | 📦 ${input.crates} ${crop.unitLabel.en} (${totalKg} kg)`,
    `✅ *Best Plan:* ${winner.title.en}`,
    `💰 *Expected Net:* ${formatINR(winner.expectedNet)} (${extraGain >= 0 ? '+' : ''}${formatINR(extraGain)} vs today)`,
    `📊 *Range:* ${formatINR(winner.p10Net)} – ${formatINR(winner.p90Net)}`,
    `⚠️ *Avoid:* ${worstScenario.title.en} (${worstScenario.lostCrates} ${crop.unitLabel.en} lost!)`,
    `🚨 *Top Risk:* ${topBottleneck.label.en} (${topBottleneck.lossPct}%)`,
  ].join('\n');

  return {
    totalKg,
    spoilageCurve,
    priceFan,
    bottlenecks,
    topBottleneck,
    scenarios,
    winner,
    todayScenario,
    worstScenario,
    buyerMatches,
    headlineAdvice: { en: headlineEn, ta: headlineTa },
    voiceScript: { en: voiceEn, ta: voiceTa },
    whatsappText,
  };
}
