import React, { useEffect, useMemo, useState } from 'react';
import {
  Cpu,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  Info,
  TrendingUp,
  TrendingDown,
  Minus,
  Radio,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import {
  buildDistrictCropForecast,
  fetchMlPricePrediction,
  fetchMlSupportedOptions,
  MlBackendResult,
  MlSupportedOptions,
  TENKASI_CHILLI_HISTORICAL,
} from '../api/mlBackendApi';
import { backendApi } from '../api/backendApi';
import { CROP_LIST, CROPS, DISTRICTS, getDistrictById } from '../data/agriData';
import { CropCategory, CropId, Language } from '../types';

interface MlBackendCardProps {
  lang: Language;
  activeCropId: CropId;
  activeDistrictId: string;
  activeLiveMandiKg?: number | null;
  onSelectCropDistrict: (cropId: CropId, districtId: string) => void;
}

const CATEGORY_TABS: {
  id: 'all' | CropCategory;
  en: string;
  ta: string;
}[] = [
  { id: 'all', en: 'All (64)', ta: 'அனைத்தும் (64)' },
  { id: 'vegetable', en: 'Veg (30)', ta: 'காய்கறி (30)' },
  { id: 'fruit', en: 'Fruits (20)', ta: 'பழம் (20)' },
  { id: 'flower', en: 'Flowers (14)', ta: 'பூ (14)' },
];

export const MlBackendCard: React.FC<MlBackendCardProps> = ({
  lang,
  activeCropId,
  activeDistrictId,
  activeLiveMandiKg = null,
  onSelectCropDistrict,
}) => {
  const [catFilter, setCatFilter] = useState<'all' | CropCategory>('all');
  const [selectedCropId, setSelectedCropId] = useState<CropId>(activeCropId);
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>(activeDistrictId);
  const [supported, setSupported] = useState<MlSupportedOptions | null>(null);
  const [mlResult, setMlResult] = useState<MlBackendResult | null>(null);
  const [localLiveMandiKg, setLocalLiveMandiKg] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  // Keep synced when user changes crop/district outside the card
  useEffect(() => {
    setSelectedCropId(activeCropId);
  }, [activeCropId]);

  useEffect(() => {
    setSelectedDistrictId(activeDistrictId);
  }, [activeDistrictId]);

  // Discover what crops/markets the connected FastAPI ML backend supports
  useEffect(() => {
    let mounted = true;
    fetchMlSupportedOptions().then((opts) => {
      if (mounted) setSupported(opts);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const selectedCrop = CROPS[selectedCropId];
  const selectedDistrict = getDistrictById(selectedDistrictId);

  const filteredCrops = useMemo(() => {
    const base =
      catFilter === 'all' ? [...CROP_LIST] : CROP_LIST.filter((c) => c.category === catFilter);
    return base.sort((a, b) => a.name.en.localeCompare(b.name.en));
  }, [catFilter]);

  const sortedDistricts = useMemo(
    () => [...DISTRICTS].sort((a, b) => a.name.localeCompare(b.name)),
    []
  );

  // Check if a crop+district pair is supported by FastAPI ML backend
  const isPairSupportedByFastApi = (cropName: string, districtName: string) => {
    const cLow = cropName.trim().toLowerCase();
    const dLow = districtName.trim().toLowerCase();
    if (supported?.connected && supported.crops.length > 0 && supported.markets.length > 0) {
      return (
        supported.crops.some((c) => c.trim().toLowerCase() === cLow) &&
        supported.markets.some((m) => m.trim().toLowerCase() === dLow)
      );
    }
    // Known default trained pair in afrin-511/-agrisense-ai-backend
    return cLow === 'green chilli' && dLow === 'tenkasi';
  };

  const isTenkasiChilli =
    selectedCropId === 'chilli' && selectedDistrictId === 'tenkasi';
  const isFastApiCandidate = isPairSupportedByFastApi(
    selectedCrop.name.en,
    selectedDistrict.name
  );
  const matchesActiveApp =
    selectedCropId === activeCropId && selectedDistrictId === activeDistrictId;

  const effectiveLiveMandiKg = matchesActiveApp ? activeLiveMandiKg : localLiveMandiKg;

  const refreshData = async () => {
    setLoading(true);
    try {
      const tasks: Promise<void>[] = [];

      if (isFastApiCandidate) {
        tasks.push(
          fetchMlPricePrediction(selectedCrop.name.en, selectedDistrict.name).then(
            (data) => setMlResult(data)
          )
        );
      } else {
        setMlResult(null);
      }

      if (!matchesActiveApp) {
        tasks.push(
          backendApi
            .fetchLiveMandiPrice(selectedDistrict, selectedCrop.id)
            .then((res) => {
              setLocalLiveMandiKg(
                res.source === 'live_agmarknet' && res.modalPriceKg
                  ? res.modalPriceKg
                  : null
              );
            })
        );
      }

      await Promise.all(tasks);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLocalLiveMandiKg(null);
    void refreshData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCropId, selectedDistrictId, supported?.connected]);

  const isLiveMl = Boolean(mlResult?.connected && mlResult?.prediction);
  const effectiveAnchorKg =
    effectiveLiveMandiKg ??
    (isLiveMl && typeof mlResult?.lastRecordedPriceKg === 'number'
      ? mlResult.lastRecordedPriceKg
      : null);

  const districtForecast = useMemo(
    () =>
      buildDistrictCropForecast(
        selectedCrop,
        selectedDistrict,
        effectiveAnchorKg
      ),
    [selectedCrop, selectedDistrict, effectiveAnchorKg]
  );

  const useCsvSnapshot = isTenkasiChilli && !isLiveMl && !effectiveLiveMandiKg;
  const liveHistorySeries = useMemo(() => {
    const pts = mlResult?.prediction?.history;
    if (!isLiveMl || !Array.isArray(pts) || pts.length < 2) return null;
    const mapped = pts.map((pt) => ({
      date: pt.date.slice(5), // MM-DD
      priceKg: Number((pt.modal_price / 100).toFixed(1)),
      isForecast: false,
    }));
    mapped.push({
      date: mlResult!.prediction!.prediction_date.slice(5) + '*',
      priceKg: Number((mlResult!.prediction!.predicted_price / 100).toFixed(1)),
      isForecast: true,
    });
    return mapped;
  }, [isLiveMl, mlResult]);

  const chartData = liveHistorySeries
    ? liveHistorySeries
    : useCsvSnapshot
    ? TENKASI_CHILLI_HISTORICAL.recentSeries
    : districtForecast.series;

  const yDomain = useMemo<[number, number]>(() => {
    const vals = chartData.map((p) => p.priceKg);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const pad = Math.max(4, Math.round((max - min) * 0.25));
    return [Math.max(0, min - pad), max + pad];
  }, [chartData]);

  const lastPrice = isLiveMl
    ? mlResult!.lastRecordedPriceKg!
    : useCsvSnapshot
    ? TENKASI_CHILLI_HISTORICAL.lastRecordedKg
    : districtForecast.baselineKg;

  const predictedPrice = isLiveMl
    ? mlResult!.predictedPriceKg!
    : useCsvSnapshot
    ? TENKASI_CHILLI_HISTORICAL.medianKg
    : districtForecast.predictedKg;

  const rangeMin =
    isLiveMl && typeof mlResult?.prediction?.min_price === 'number'
      ? Number((mlResult.prediction.min_price / 100).toFixed(1))
      : useCsvSnapshot
      ? TENKASI_CHILLI_HISTORICAL.minKg
      : Math.min(districtForecast.minKg, lastPrice, predictedPrice);
  const rangeMax =
    isLiveMl && typeof mlResult?.prediction?.max_price === 'number'
      ? Number((mlResult.prediction.max_price / 100).toFixed(1))
      : useCsvSnapshot
      ? TENKASI_CHILLI_HISTORICAL.maxKg
      : Math.max(districtForecast.maxKg, lastPrice, predictedPrice);

  const deltaPct = lastPrice > 0
    ? Number((((predictedPrice - lastPrice) / lastPrice) * 100).toFixed(1))
    : 0;
  const trend: 'up' | 'stable' | 'down' =
    deltaPct >= 2 ? 'up' : deltaPct <= -2 ? 'down' : 'stable';

  const handleCategoryChange = (next: 'all' | CropCategory) => {
    setCatFilter(next);
    if (next !== 'all' && CROPS[selectedCropId].category !== next) {
      const firstInCat = CROP_LIST.find((c) => c.category === next);
      if (firstInCat) setSelectedCropId(firstInCat.id);
    }
  };

  return (
    <div className="bg-white rounded-2xl border-2 border-teal-200 p-3.5 shadow-sm flex flex-col gap-2.5">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center shrink-0">
            <Cpu className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-slate-900 truncate">
              {lang === 'ta'
                ? 'விலை கணிப்பு & Python ML (64 பயிர் × 38 மாவட்டம்)'
                : 'Price Forecast & Python ML (64 Crops × 38 Districts)'}
            </div>
            <div className="text-[10px] font-semibold text-slate-500 truncate">
              {lang === 'ta'
                ? `${selectedCrop.emoji} ${selectedCrop.name.ta} • ${selectedDistrict.nameTa}`
                : `${selectedCrop.emoji} ${selectedCrop.name.en} • ${selectedDistrict.name}`}
            </div>
          </div>
        </div>
        <button
          onClick={() => void refreshData()}
          className="w-7 h-7 rounded-full bg-slate-100 hover:bg-teal-100 text-slate-600 flex items-center justify-center shrink-0"
          title={lang === 'ta' ? 'புதுப்பிக்கவும்' : 'Refresh price prediction'}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-0.5">
        {CATEGORY_TABS.map((ct) => (
          <button
            key={ct.id}
            onClick={() => handleCategoryChange(ct.id)}
            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold whitespace-nowrap border transition ${
              catFilter === ct.id
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-teal-300'
            }`}
          >
            {lang === 'ta' ? ct.ta : ct.en}
          </button>
        ))}
      </div>

      {/* Crop & District Selectors (ALL 64 Crops x ALL 38 TN Districts) */}
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-0.5">
          <span className="text-[9.5px] font-bold text-slate-500">
            {lang === 'ta' ? 'பயிர் தேர்வு' : 'Select Crop'}
          </span>
          <select
            value={selectedCropId}
            onChange={(e) => setSelectedCropId(e.target.value as CropId)}
            className="w-full bg-slate-50 border border-slate-200 focus:border-teal-500 outline-none rounded-xl px-2 py-1.5 text-[11px] font-bold text-slate-800"
          >
            {filteredCrops.map((c) => {
              const mlMark = isPairSupportedByFastApi(c.name.en, selectedDistrict.name)
                ? ' ★ML'
                : '';
              return (
                <option key={c.id} value={c.id}>
                  {c.emoji} {lang === 'ta' ? c.name.ta : c.name.en}
                  {mlMark}
                </option>
              );
            })}
          </select>
        </label>

        <label className="flex flex-col gap-0.5">
          <span className="text-[9.5px] font-bold text-slate-500">
            {lang === 'ta' ? 'மாவட்டம் தேர்வு (38)' : 'Select District (38)'}
          </span>
          <select
            value={selectedDistrictId}
            onChange={(e) => setSelectedDistrictId(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 focus:border-teal-500 outline-none rounded-xl px-2 py-1.5 text-[11px] font-bold text-slate-800"
          >
            {sortedDistricts.map((d) => {
              const mlMark = isPairSupportedByFastApi(selectedCrop.name.en, d.name)
                ? ' ★ML'
                : '';
              return (
                <option key={d.id} value={d.id}>
                  {lang === 'ta' ? d.nameTa : d.name}
                  {mlMark}
                </option>
              );
            })}
          </select>
        </label>
      </div>

      {/* Source Status Pill */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {isLiveMl ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3 h-3" />
            {mlResult?.prediction?.data_source === 'agmarknet_snapshot_2025'
              ? lang === 'ta'
                ? '2025 உழவர் சந்தை நேரடி பதிவு'
                : 'Agmarknet 2025 Recorded Rate'
              : mlResult?.prediction?.data_source === 'state_snapshot_2025'
              ? lang === 'ta'
                ? 'தமிழக சராசரி (2025 Agmarknet)'
                : 'TN Median (2025 Agmarknet)'
              : lang === 'ta'
              ? 'நேரடி FastAPI ML இணைப்பு'
              : 'Live FastAPI ML Connected'}
          </span>
        ) : effectiveLiveMandiKg ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-300">
            <Radio className="w-3 h-3" />
            {lang === 'ta'
              ? 'நேரடி Agmarknet + கணிப்பு'
              : 'Live Agmarknet + Forecast'}
          </span>
        ) : useCsvSnapshot ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            <Info className="w-3 h-3" />
            {lang === 'ta'
              ? '2025 சரிபார்க்கப்பட்ட தரவு (Render தயார்)'
              : '2025 Dataset Snapshot (Render Ready)'}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
            <Info className="w-3 h-3" />
            {lang === 'ta'
              ? 'மாவட்ட விலை கணிப்பு (மதிப்பீடு)'
              : 'TN District Forecast (Estimated)'}
          </span>
        )}

        <span className="text-[9.5px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
          {useCsvSnapshot
            ? `${TENKASI_CHILLI_HISTORICAL.rows} rows • ${TENKASI_CHILLI_HISTORICAL.dateRange}`
            : isLiveMl
            ? mlResult!.prediction!.algorithm
            : '2,432 combos ready'}
        </span>
      </div>

      {/* Prediction KPI Strip */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-slate-50 rounded-xl p-2 border border-slate-200">
          <div className="text-[9.5px] font-bold text-slate-500">
            {useCsvSnapshot || isLiveMl
              ? lang === 'ta'
                ? 'கடைசி விலை'
                : 'Last Price'
              : lang === 'ta'
              ? 'இன்றைய விலை'
              : 'Today Rate'}
          </div>
          <div className="text-sm font-black text-slate-900">₹{lastPrice}/kg</div>
        </div>

        <div className="bg-teal-50 rounded-xl p-2 border border-teal-200">
          <div className="text-[9.5px] font-bold text-teal-800">
            {isLiveMl
              ? lang === 'ta'
                ? 'ML கணிப்பு'
                : 'ML Predicted'
              : useCsvSnapshot
              ? lang === 'ta'
                ? 'சராசரி விலை'
                : 'Median Rate'
              : lang === 'ta'
              ? 'நாளை கணிப்பு'
              : 'Next-Day Est.'}
          </div>
          <div className="text-sm font-black text-teal-900 flex items-center justify-center gap-0.5">
            <span>₹{predictedPrice}/kg</span>
          </div>
          {!useCsvSnapshot && (
            <div
              className={`text-[9.5px] font-extrabold inline-flex items-center gap-0.5 ${
                trend === 'up'
                  ? 'text-emerald-700'
                  : trend === 'down'
                  ? 'text-red-600'
                  : 'text-slate-500'
              }`}
            >
              {trend === 'up' ? (
                <TrendingUp className="w-2.5 h-2.5" />
              ) : trend === 'down' ? (
                <TrendingDown className="w-2.5 h-2.5" />
              ) : (
                <Minus className="w-2.5 h-2.5" />
              )}
              {deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`}
            </div>
          )}
        </div>

        <div className="bg-slate-50 rounded-xl p-2 border border-slate-200">
          <div className="text-[9.5px] font-bold text-slate-500">
            {useCsvSnapshot
              ? lang === 'ta'
                ? '2025 வரம்பு'
                : '2025 Range'
              : lang === 'ta'
              ? '7 நாள் வரம்பு'
              : '7d Range'}
          </div>
          <div className="text-xs font-black text-slate-800 mt-0.5">
            ₹{rangeMin}–₹{rangeMax}
          </div>
        </div>
      </div>

      {/* Dynamic Trend Chart */}
      <div className="h-32 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="date" tick={{ fontSize: 9.5 }} />
            <YAxis domain={yDomain} tick={{ fontSize: 9.5 }} unit="₹" />
            <Tooltip
              formatter={(val, _name, item) => [
                `₹${val}/kg`,
                useCsvSnapshot
                  ? lang === 'ta'
                    ? '2025 மண்டி விலை'
                    : 'Historical Modal'
                  : item?.payload?.isForecast
                  ? lang === 'ta'
                    ? 'கணிப்பு விலை'
                    : 'Forecast Rate'
                  : lang === 'ta'
                  ? 'மாவட்ட விலை'
                  : 'Baseline Rate',
              ]}
            />
            {!useCsvSnapshot && !liveHistorySeries && (
              <ReferenceLine
                x="Today"
                stroke="#94A3B8"
                strokeDasharray="4 4"
                label={{ value: lang === 'ta' ? 'இன்று' : 'Now', fontSize: 9, fill: '#475569' }}
              />
            )}
            <Line
              type="monotone"
              dataKey="priceKg"
              stroke={effectiveLiveMandiKg ? '#0284C7' : '#0F766E'}
              strokeWidth={2.5}
              dot={(props) => {
                const { cx, cy, payload, index } = props;
                if (typeof cx !== 'number' || typeof cy !== 'number') return <g key={index} />;
                return (
                  <circle
                    key={index}
                    cx={cx}
                    cy={cy}
                    r={payload?.isForecast ? 3.5 : 3}
                    fill={payload?.isForecast ? '#F59E0B' : '#0F766E'}
                    stroke="#FFFFFF"
                    strokeWidth={1.2}
                  />
                );
              }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Live Prediction Metadata & Metrics if Connected */}
      {isLiveMl && mlResult?.prediction && (
        <div className="flex flex-col gap-1.5 bg-teal-50 border border-teal-100 rounded-xl px-2.5 py-2">
          <div className="flex items-center justify-between text-[10px] font-bold text-teal-900 flex-wrap gap-1">
            <span>
              {lang === 'ta'
                ? `கடைசி பதிவு: ${mlResult.prediction.last_recorded_date}`
                : `Last recorded: ${mlResult.prediction.last_recorded_date}`}
            </span>
            <span>
              {lang === 'ta'
                ? `கணிப்பு தேதி: ${mlResult.prediction.prediction_date}`
                : `Predicted for: ${mlResult.prediction.prediction_date}`}
            </span>
          </div>
          {mlResult.metrics && (
            <div className="flex flex-wrap gap-1.5 text-[10px] font-bold text-teal-900">
              {Object.entries(mlResult.metrics).map(([k, v]) => (
                <span key={k} className="bg-white px-2 py-0.5 rounded-full border border-teal-200">
                  {k.toUpperCase()}: {typeof v === 'number' ? v.toFixed(2) : v}
                </span>
              ))}
            </div>
          )}
          <p className="text-[9.5px] font-medium text-teal-800 leading-snug">
            {lang === 'ta'
              ? 'குறிப்பு: இது 2025 வரலாற்று தரவின் சோதனை கணிப்பு; நேரடி சந்தை விலை அல்ல.'
              : mlResult.prediction.note}
          </p>
        </div>
      )}

      {/* Honest Explanation when not on Live FastAPI ML */}
      {!isLiveMl && (
        <p className="text-[10px] font-medium text-slate-500 leading-snug">
          {isTenkasiChilli
            ? lang === 'ta'
              ? 'குறிப்பு: afrin-511/-agrisense-ai-backend Render-ல் deploy ஆனவுடன் Vercel-ல் ML_BACKEND_URL சேர்க்கவும். தற்போது 2025 சரிபார்க்கப்பட்ட தரவு காட்டப்படுகிறது.'
              : mlResult?.reason ||
                'Showing verified 2025 Tenkasi Green Chilli CSV snapshot until ML_BACKEND_URL is live.'
            : lang === 'ta'
            ? effectiveLiveMandiKg
              ? 'இன்றைய நேரடி Agmarknet மண்டி விலையை அடிப்படையாகக் கொண்ட 7-நாள் கணிப்பு. Python FastAPI ML தற்போது தென்காசி பச்சை மிளகாய்க்கு மட்டுமே பயிற்சி அளிக்கப்பட்டுள்ளது.'
              : '64 பயிர்கள் × 38 தமிழக மாவட்டங்களுக்கான அடிப்படை விலை மற்றும் வரத்து அழுத்தத்தைக் கொண்ட மதிப்பீட்டு கணிப்பு. (FastAPI ML தற்போது தென்காசி பச்சை மிளகாய்க்கு மட்டுமே உள்ளது.)'
            : effectiveLiveMandiKg
            ? '7-day forecast anchored to today’s live Agmarknet mandi rate. FastAPI ML backend currently trains Green Chilli + Tenkasi only.'
            : 'Estimated 7-day trend from verified TN district multipliers, volatility & arrival pressure. FastAPI ML backend currently trains Green Chilli + Tenkasi only.'}
        </p>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-2">
        {!matchesActiveApp && (
          <button
            onClick={() => onSelectCropDistrict(selectedCropId, selectedDistrictId)}
            className="flex-1 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
          >
            <span>
              {lang === 'ta'
                ? `${selectedCrop.name.ta} • ${selectedDistrict.nameTa} சார்ட்டில் ஏற்று`
                : `Load ${selectedCrop.name.en} • ${selectedDistrict.name}`}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
        {!isTenkasiChilli && (
          <button
            onClick={() => {
              setCatFilter('all');
              setSelectedCropId('chilli');
              setSelectedDistrictId('tenkasi');
            }}
            className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-slate-700 text-[11px] font-extrabold transition whitespace-nowrap"
          >
            {lang === 'ta' ? '★ தென்காசி மிளகாய் ML' : '★ Tenkasi Chilli ML'}
          </button>
        )}
      </div>
    </div>
  );
};
