import { BuyerOrder, CropId, CropInfo, DistrictInfo, SalesLedgerEntry } from '../types';
import { CROPS } from '../data/agriData';

export interface OrderCalcInput {
  crop: CropInfo;
  qtyKg: number;
  buyerRateKg: number;
  marketRateKg: number;
  distanceKm?: number;
  gstPct?: number; // 0% for fresh raw agri produce, 5% optional for packed/processed
  transportDelayHours?: number;
}

export interface OrderBreakdown {
  grossAmount: number;
  marketEquivalent: number;
  extraGainVsMarket: number;
  gstPct: number;
  gstAmount: number;
  transportCost: number;
  spoilageLossAmount: number;
  netProfit: number;
}

export function calculateOrderBreakdown({
  crop,
  qtyKg,
  buyerRateKg,
  marketRateKg,
  distanceKm = 18,
  gstPct = 0,
  transportDelayHours = 4,
}: OrderCalcInput): OrderBreakdown {
  const safeQty = Math.max(1, Math.round(qtyKg));
  const grossAmount = Math.round(safeQty * buyerRateKg);
  const marketEquivalent = Math.round(safeQty * marketRateKg);
  const extraGainVsMarket = grossAmount - marketEquivalent;
  const gstAmount = Math.round((grossAmount * gstPct) / 100);
  // ₹3.5 / km base mini-truck + ₹0.45 / kg handling
  const transportCost = Math.round(Math.max(180, distanceKm * 18 + safeQty * 0.45));
  // Light transit spoilage factor tied to crop perishability & delay hours
  const lossPct = Math.min(
    0.18,
    Math.max(0.01, (transportDelayHours / Math.max(24, crop.shelfLifeAmbientDays * 24)) * crop.q10Perishability * 0.8)
  );
  const spoilageLossAmount = Math.round(grossAmount * lossPct);
  const netProfit = Math.max(0, grossAmount - gstAmount - transportCost - spoilageLossAmount);

  return {
    grossAmount,
    marketEquivalent,
    extraGainVsMarket,
    gstPct,
    gstAmount,
    transportCost,
    spoilageLossAmount,
    netProfit,
  };
}

export interface StorageOpinion {
  action: 'sell_now' | 'store';
  badge: { en: string; ta: string };
  windowLabel: { en: string; ta: string };
  lossPct: number;
}

/**
 * Simple PS-04 Sell-Now vs Store opinion for any crop lot
 * based on perishability, cold shelf-life, ambient heat & humidity.
 */
export function getStorageOpinion(
  crop: CropInfo,
  tempC: number,
  humidityPct: number
): StorageOpinion {
  const heatFactor = tempC >= 33 ? 1.25 : tempC >= 29 ? 1.0 : 0.85;
  const humFactor = humidityPct >= 75 ? 1.15 : 1.0;
  const ambientLife = crop.shelfLifeAmbientDays / (heatFactor * humFactor);

  if (crop.category === 'flower' || ambientLife <= 4.5 || crop.q10Perishability >= 1.9) {
    const days = Math.max(1, Math.round(Math.min(3, ambientLife)));
    return {
      action: 'sell_now',
      badge: { en: 'Sell Now', ta: 'உடனே விற்க' },
      windowLabel: { en: `Within ${days}d`, ta: `${days} நாளில்` },
      lossPct: Math.min(28, Math.round(crop.q10Perishability * 7 * heatFactor)),
    };
  }

  const holdDays = Math.min(14, Math.max(4, Math.round(crop.shelfLifeColdDays * 0.25)));
  return {
    action: 'store',
    badge: { en: 'Store Safe', ta: 'சேமிக்கலாம்' },
    windowLabel: { en: `Sell in ${holdDays}d`, ta: `${holdDays} நாளில் விற்க` },
    lossPct: Math.max(2, Math.round(crop.q10Perishability * 3.5)),
  };
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function buildOrderFromOffer(params: {
  id?: string;
  stockId?: string;
  cropId: CropId;
  buyerName: string;
  buyerPhone: string;
  buyerVerified?: boolean;
  qtyKg: number;
  buyerRateKg: number;
  marketRateKg: number;
  distanceKm?: number;
  gstPct?: number;
  status?: BuyerOrder['status'];
}): BuyerOrder {
  const crop = CROPS[params.cropId];
  const calc = calculateOrderBreakdown({
    crop,
    qtyKg: params.qtyKg,
    buyerRateKg: params.buyerRateKg,
    marketRateKg: params.marketRateKg,
    distanceKm: params.distanceKm,
    gstPct: params.gstPct ?? 0,
  });
  return {
    id: params.id ?? `ord-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    stockId: params.stockId,
    cropId: params.cropId,
    buyerName: params.buyerName,
    buyerPhone: params.buyerPhone,
    buyerVerified: params.buyerVerified ?? true,
    qtyKg: Math.round(params.qtyKg),
    crates: Math.max(1, Math.round(params.qtyKg / crop.crateKg)),
    buyerRateKg: Math.round(params.buyerRateKg),
    marketRateKg: Math.round(params.marketRateKg),
    ...calc,
    status: params.status ?? 'ordered',
    createdAt: todayIso(),
  };
}

export function createDemoIncomingOrders(district: DistrictInfo, cropId: CropId): BuyerOrder[] {
  const crop = CROPS[cropId];
  const marketRate = Math.max(10, Math.round(crop.basePriceKg * district.priceMultiplier));
  const buyerRate = Math.round(marketRate * 1.18);
  return [
    buildOrderFromOffer({
      id: `demo-ord-${district.id}-${cropId}`,
      cropId,
      buyerName: 'FreshBasket Direct',
      buyerPhone: '+91 97890 55102',
      buyerVerified: true,
      qtyKg: crop.crateKg * 12,
      buyerRateKg: buyerRate,
      marketRateKg: marketRate,
      distanceKm: 16,
      gstPct: 0,
      status: 'ordered',
    }),
  ];
}

export function createInitialLedgerEntries(district: DistrictInfo): SalesLedgerEntry[] {
  const now = new Date();
  const fmt = (daysAgo: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().slice(0, 10);
  };
  const tom = CROPS.tomato;
  const oni = CROPS.onion;
  const tomRate = Math.round(tom.basePriceKg * district.priceMultiplier);
  const oniRate = Math.round(oni.basePriceKg * district.priceMultiplier);
  return [
    {
      id: 'seed-sale-1',
      date: fmt(2),
      cropId: 'tomato',
      buyerName: `${district.name} GreenRoots FPO`,
      qtyKg: 350,
      crates: 14,
      buyerRateKg: Math.round(tomRate * 1.16),
      marketRateKg: tomRate,
      gstAmount: 0,
      transportCost: 420,
      netProfit: Math.round(350 * tomRate * 1.16 - 420),
      extraGain: Math.round(350 * (Math.round(tomRate * 1.16) - tomRate)),
      status: 'order_placed',
    },
    {
      id: 'seed-sale-2',
      date: fmt(6),
      cropId: 'onion',
      buyerName: 'Kaveri Wholesale',
      qtyKg: 500,
      crates: 10,
      buyerRateKg: Math.round(oniRate * 1.14),
      marketRateKg: oniRate,
      gstAmount: 0,
      transportCost: 580,
      netProfit: Math.round(500 * oniRate * 1.14 - 580),
      extraGain: Math.round(500 * (Math.round(oniRate * 1.14) - oniRate)),
      status: 'order_placed',
    },
  ];
}
