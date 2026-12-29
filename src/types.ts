export type Language = 'en' | 'ta';
export type ViewMode = 'farmer' | 'expert';
export type AppTab = 'home' | 'market' | 'plan' | 'map' | 'match' | 'profile';
export type CropCategory = 'vegetable' | 'fruit' | 'flower';

export type CropId =
  // Fruits (20)
  | 'apple' | 'banana' | 'mango' | 'orange' | 'grapes' | 'papaya' | 'guava'
  | 'pomegranate' | 'watermelon' | 'muskmelon' | 'pineapple' | 'sapota' | 'lemon'
  | 'sweet_lime' | 'jackfruit' | 'custard_apple' | 'amla' | 'dragon_fruit' | 'fig' | 'pear'
  // Vegetables (30)
  | 'tomato' | 'onion' | 'small_onion' | 'potato' | 'brinjal' | 'drumstick' | 'okra'
  | 'chilli' | 'carrot' | 'beetroot' | 'cabbage' | 'cauliflower' | 'beans' | 'broad_beans'
  | 'cluster_beans' | 'bottle_gourd' | 'bitter_gourd' | 'snake_gourd' | 'ridge_gourd'
  | 'ash_gourd' | 'pumpkin' | 'cucumber' | 'radish' | 'sweet_potato' | 'tapioca'
  | 'raw_banana' | 'yam' | 'garlic' | 'ginger' | 'coconut'
  // Flowers (14 unique — Crossandra / Kanakambaram unified with both aliases)
  | 'jasmine' | 'rose' | 'marigold' | 'chrysanthemum' | 'tuberose' | 'crossandra'
  | 'lotus' | 'hibiscus' | 'mullai' | 'nerium' | 'globe_amaranth' | 'sunflower'
  | 'lily' | 'daffodil';

export interface CropInfo {
  id: CropId;
  category: CropCategory;
  name: { en: string; ta: string };
  tanglish: string[];
  emoji: string;
  crateKg: number;
  unitLabel: { en: string; ta: string };
  basePriceKg: number;
  idealTempC: number;
  shelfLifeAmbientDays: number;
  shelfLifeColdDays: number;
  q10Perishability: number;
  priceVolatility: number;
  coldStoreCostPerKgPerDay: number;
  color: string;
  season: 'All Season' | 'Summer' | 'Winter' | 'Monsoon';
  rating: number;
  ratedCount: number;
  badge: string;
  description: { en: string; ta: string };
}

export interface DistrictInfo {
  id: string;
  name: string;
  nameTa: string;
  lat: number;
  lng: number;
  defaultTempC: number;
  defaultHumidity: number;
  localMandiName: string;
  cityMandiName: string;
  cityMandiDistanceKm: number;
  priceMultiplier: number;
  arrivalPressure: number;
}

export interface FarmerProfile {
  id: string;
  name: string;
  phone: string;
  districtId: string;
  village: string;
  mainCrop: CropId;
  farmAcres: number;
  createdAt: string;
  voiceCreated: boolean;
}

export interface HarvestInput {
  cropId: CropId;
  crates: number;
  ambientTempC: number;
  humidityPct: number;
  transportDelayHours: number;
  arrivalSurgePct: number;
  storageDays: number;
  hasColdStoreAccess: boolean;
}

export interface WeatherLive {
  tempC: number;
  humidityPct: number;
  condition: string;
  windKmh: number;
  source: 'live' | 'cached';
  updatedAt: string;
}

export interface DailyWeatherForecast {
  date: string;
  dayLabel: string;
  dayLabelTa: string;
  maxTempC: number;
  rainProbPct: number;
  rainMm: number;
  weatherCode: number;
  condition: 'sunny' | 'cloudy' | 'rain' | 'storm';
  risk: RiskLevel;
  riskTag: { en: string; ta: string };
}

export interface WeatherForecastBundle {
  days: DailyWeatherForecast[];
  source: 'live' | 'cached';
  updatedAt: string;
  severity: RiskLevel;
  hazardDay?: DailyWeatherForecast;
  bestDispatchDay: string;
  bestDispatchDayTa: string;
  alertTitle: { en: string; ta: string };
  alertMessage: { en: string; ta: string };
}

export interface SpoilagePoint {
  day: number;
  label: string;
  ambientPct: number;
  coldPct: number;
  transitImpactPct: number;
}

export interface PriceForecastPoint {
  dayOffset: number;
  label: string;
  actual?: number;
  p10?: number;
  p50?: number;
  p90?: number;
}

export type RiskLevel = 'low' | 'medium' | 'high';

export interface BottleneckStage {
  id: string;
  label: { en: string; ta: string };
  detail: { en: string; ta: string };
  lossPct: number;
  risk: RiskLevel;
}

export interface ScenarioResult {
  id: 'sell_today' | 'store_ambient' | 'cold_store' | 'ship_city';
  title: { en: string; ta: string };
  shortTag: { en: string; ta: string };
  expectedNet: number;
  p10Net: number;
  p90Net: number;
  lossPct: number;
  lostCrates: number;
  lostKg: number;
  sellableKg: number;
  grossRevenue: number;
  storageCost: number;
  transportCost: number;
  deltaVsToday: number;
  deltaPct: number;
  downsideRiskAmount: number; // p10Net - todayExpectedNet (negative when falling price causes loss vs selling today)
  available: boolean; // false when cold storage is unavailable or city price has no real data
  priceUsedLabel: string;
  risk: RiskLevel;
  recommended: boolean;
  avoid: boolean;
  reason: { en: string; ta: string };
}

export interface MarketNode {
  id: string;
  name: string;
  type: 'mandi' | 'cold_storage' | 'buyer' | 'fpo';
  lat: number;
  lng: number;
  distanceKm: number;
  travelHours: number;
  verified: boolean;
  rating: number;
  phone: string;
  pricePerKg?: number;
  arrivalLevel?: 'low' | 'normal' | 'high';
  capacityTons?: number;
  dailyCostPerCrate?: number;
  pickupReady?: boolean;
  cropsAccepted: CropId[];
  routeRisk: RiskLevel;
}

export type LocationPermissionState = 'prompt' | 'while_using' | 'only_this_time' | 'denied';

export interface BuyerTrustReport {
  trustScore: number; // 0 - 100
  verdict: 'real' | 'caution' | 'suspicious';
  badgeLabel: { en: string; ta: string };
  checks: {
    label: { en: string; ta: string };
    passed: boolean;
    detail: { en: string; ta: string };
  }[];
  warningText?: { en: string; ta: string };
}

export interface BuyerMatch {
  node: MarketNode;
  score: number;
  netPayout: number;
  transportCost: number;
  transitLossPct: number;
  tag: { en: string; ta: string };
  reason: { en: string; ta: string };
  trust: BuyerTrustReport;
}

export type ConfidenceLevel = 'low' | 'medium' | 'high';
export type DemandTrend = 'rising' | 'steady' | 'falling' | 'unknown';

export interface ForecastOutput {
  totalKg: number;
  spoilageCurve: SpoilagePoint[];
  priceFan: PriceForecastPoint[];
  bottlenecks: BottleneckStage[];
  topBottleneck: BottleneckStage;
  weakestPoint: 'storage' | 'transport';
  priceRiskLevel: RiskLevel;
  priceRiskPct: number; // abs(p10 change %)
  scenarios: ScenarioResult[];
  winner: ScenarioResult;
  todayScenario: ScenarioResult;
  worstScenario: ScenarioResult;
  buyerMatches: BuyerMatch[];
  headlineAdvice: { en: string; ta: string };
  voiceScript: { en: string; ta: string };
  whatsappText: string;
  // Honesty / Provenance metadata
  confidence: ConfidenceLevel;
  dataDate: string;
  priceSourceLabel: string;
  mlUsed: boolean;
  mlNote: string;
  demandTrend: DemandTrend;
  arrivalsAvailable: boolean;
  cityPriceSource: string;
  todayRateKg: number;
  sampleCount: number;
}

export interface SaleHistoryItem {
  id: string;
  date: string;
  cropId: CropId;
  crates: number;
  kg: number;
  recommendedOption: string;
  expectedProfit: number;
  savedAmount: number;
  actualPriceKg?: number;
}

export type StockStatus = 'harvested' | 'stored' | 'listed' | 'sold';

export interface HarvestStockItem {
  id: string;
  cropId: CropId;
  qtyKg: number;
  crates: number;
  farmerPriceKg: number;
  status: StockStatus;
  addedAt: string; // YYYY-MM-DD
  storedAt?: string;
}

export interface BuyerOrder {
  id: string;
  stockId?: string;
  cropId: CropId;
  buyerName: string;
  buyerPhone: string;
  buyerVerified: boolean;
  qtyKg: number;
  crates: number;
  buyerRateKg: number;
  marketRateKg: number;
  gstPct: number; // 0% fresh agri exempt, 5% optional packed/processed
  gstAmount: number;
  transportCost: number;
  spoilageLossAmount: number;
  grossAmount: number;
  marketEquivalent: number;
  extraGainVsMarket: number;
  netProfit: number;
  status: 'ordered' | 'confirmed' | 'rejected';
  createdAt: string; // YYYY-MM-DD
  confirmedAt?: string; // YYYY-MM-DD
}

export interface SalesLedgerEntry {
  id: string;
  date: string; // YYYY-MM-DD
  cropId: CropId;
  buyerName: string;
  qtyKg: number;
  crates: number;
  buyerRateKg: number;
  marketRateKg: number;
  gstAmount: number;
  transportCost: number;
  netProfit: number;
  extraGain: number;
  status: 'order_placed';
}
