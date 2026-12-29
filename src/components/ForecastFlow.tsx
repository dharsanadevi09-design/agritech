import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Volume2,
  StopCircle,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Snowflake,
  Truck,
  TrendingUp,
  TrendingDown,
  Minus,
  HelpCircle,
  Sliders,
  Info,
  WifiOff,
  Loader2,
  CalendarDays,
  Package,
  Store,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import {
  CropId,
  DistrictInfo,
  ForecastOutput,
  HarvestInput,
  Language,
  RiskLevel,
  ScenarioResult,
} from '../types';
import { CROP_LIST, CROPS, DISTRICTS } from '../data/agriData';
import { speakText, stopSpeaking } from '../services/speech';

interface ForecastFlowProps {
  input: HarvestInput;
  district: DistrictInfo;
  forecast: ForecastOutput;
  lang: Language;
  isOffline: boolean;
  mandiLoading: boolean;
  mandiError?: string;
  onChangeInput: (patch: Partial<HarvestInput>) => void;
  onChangeDistrict: (districtId: string) => void;
}

function fmtINR(v: number): string {
  return '₹' + Math.round(v).toLocaleString('en-IN');
}

function RiskBadge({ risk, lang }: { risk: RiskLevel; lang: Language }) {
  const meta =
    risk === 'high'
      ? {
          icon: <ShieldAlert className="w-3.5 h-3.5 shrink-0" />,
          label: lang === 'ta' ? 'அதிக அபாயம்' : 'High Risk',
          cls: 'bg-red-100 text-red-900 border-red-400',
        }
      : risk === 'medium'
      ? {
          icon: <AlertTriangle className="w-3.5 h-3.5 shrink-0" />,
          label: lang === 'ta' ? 'நடுத்தர அபாயம்' : 'Medium Risk',
          cls: 'bg-amber-100 text-amber-950 border-amber-400',
        }
      : {
          icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
          label: lang === 'ta' ? 'குறைந்த அபாயம்' : 'Low Risk',
          cls: 'bg-emerald-100 text-emerald-950 border-emerald-400',
        };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold border ${meta.cls}`}>
      {meta.icon}
      <span>{meta.label}</span>
    </span>
  );
}

function scenarioIcon(id: ScenarioResult['id']) {
  if (id === 'cold_store') return <Snowflake className="w-5 h-5 text-sky-700 shrink-0" />;
  if (id === 'ship_city') return <Truck className="w-5 h-5 text-amber-700 shrink-0" />;
  if (id === 'store_ambient') return <Package className="w-5 h-5 text-orange-700 shrink-0" />;
  return <Store className="w-5 h-5 text-emerald-700 shrink-0" />;
}

export const ForecastFlow: React.FC<ForecastFlowProps> = ({
  input,
  district,
  forecast,
  lang,
  isOffline,
  mandiLoading,
  mandiError,
  onChangeInput,
  onChangeDistrict,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [showMore, setShowMore] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [openWhyId, setOpenWhyId] = useState<string | null>(null);

  const crop = CROPS[input.cropId];

  const sortedScenarios = useMemo(() => {
    return [...forecast.scenarios].sort((a, b) => {
      if (a.available !== b.available) return a.available ? -1 : 1;
      return b.expectedNet - a.expectedNet;
    });
  }, [forecast.scenarios]);

  const handleToggleSpeak = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    } else {
      setSpeaking(true);
      speakText(forecast.voiceScript[lang], lang, () => setSpeaking(false));
    }
  };

  const trendMeta =
    forecast.demandTrend === 'rising'
      ? { icon: <TrendingUp className="w-4 h-4 text-emerald-700" />, label: lang === 'ta' ? 'உயர்கிறது' : 'Rising' }
      : forecast.demandTrend === 'falling'
      ? { icon: <TrendingDown className="w-4 h-4 text-red-700" />, label: lang === 'ta' ? 'குறைகிறது' : 'Falling' }
      : forecast.demandTrend === 'steady'
      ? { icon: <Minus className="w-4 h-4 text-slate-700" />, label: lang === 'ta' ? 'நிலையானது' : 'Steady' }
      : { icon: <Info className="w-4 h-4 text-slate-500" />, label: lang === 'ta' ? 'தரவு போதாது' : 'Not enough data' };

  const confLabel =
    forecast.confidence === 'high'
      ? lang === 'ta'
        ? 'அதிக நம்பிக்கை'
        : 'High confidence'
      : forecast.confidence === 'medium'
      ? lang === 'ta'
        ? 'நடுத்தர நம்பிக்கை'
        : 'Medium confidence'
      : lang === 'ta'
      ? 'குறைந்த நம்பிக்கை'
      : 'Low confidence';

  return (
    <div className="flex flex-col gap-3 pb-4">
      {/* Status Banners: Offline / Loading / Error */}
      {isOffline && (
        <div className="bg-slate-900 text-white rounded-2xl px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold shadow">
          <WifiOff className="w-4 h-4 text-amber-300 shrink-0" />
          <span>
            {lang === 'ta'
              ? 'ஆஃப்லைன் — சேமித்த தரவு & உள்ளூர் கணக்கீடு இயங்குகிறது.'
              : 'Offline — using saved data and local calculations.'}
          </span>
        </div>
      )}
      {!isOffline && mandiLoading && (
        <div className="glass-card rounded-2xl px-3.5 py-2 flex items-center gap-2 text-xs font-bold text-emerald-950">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-700 shrink-0" />
          <span>
            {lang === 'ta' ? 'இன்றைய மண்டி விலை தேடப்படுகிறது…' : 'Checking today’s mandi price…'}
          </span>
        </div>
      )}
      {!isOffline && !mandiLoading && mandiError && (
        <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-2xl px-3.5 py-2 flex items-center gap-2 text-xs font-bold">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
          <span>{mandiError}</span>
        </div>
      )}

      {/* Clear 3-Step Navigation Bar */}
      <div className="grid grid-cols-3 gap-1.5 glass-card p-1.5 rounded-2xl">
        {[
          { num: 1 as const, en: '1. Crop', ta: '1. பயிர்' },
          { num: 2 as const, en: '2. Advice', ta: '2. முடிவு' },
          { num: 3 as const, en: '3. Compare', ta: '3. ஒப்பிடு' },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num)}
            className={`py-2.5 rounded-xl text-sm font-black transition ${
              step === s.num
                ? 'bg-[#123526] text-white shadow'
                : 'text-slate-700 hover:bg-white/60'
            }`}
          >
            {lang === 'ta' ? s.ta : s.en}
          </button>
        ))}
      </div>

      {/* ==================== STEP 1: ENTER CROP ==================== */}
      {step === 1 && (
        <div className="glass-card-strong rounded-3xl p-4 flex flex-col gap-4">
          <h2 className="text-lg font-black text-slate-900">
            {lang === 'ta' ? 'உங்கள் பயிர் விவரம்' : 'Enter your crop'}
          </h2>

          {/* Crop */}
          <label className="flex flex-col gap-1">
            <span className="text-xs font-extrabold text-slate-700">
              {lang === 'ta' ? 'பயிர்' : 'Crop'}
            </span>
            <select
              value={input.cropId}
              onChange={(e) => onChangeInput({ cropId: e.target.value as CropId })}
              className="w-full bg-white border-2 border-slate-300 focus:border-emerald-700 outline-none rounded-2xl px-3.5 py-3 text-base font-bold text-slate-900"
            >
              {CROP_LIST.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {lang === 'ta' ? c.name.ta : c.name.en}
                </option>
              ))}
            </select>
          </label>

          {/* Quantity */}
          <label className="flex flex-col gap-1">
            <div className="flex justify-between text-xs font-extrabold text-slate-700">
              <span>{lang === 'ta' ? `அளவு (${crop.unitLabel.ta})` : `Quantity (${crop.unitLabel.en})`}</span>
              <span className="text-emerald-800">{forecast.totalKg.toLocaleString('en-IN')} kg</span>
            </div>
            <input
              type="number"
              min={1}
              max={1000}
              value={input.crates}
              onChange={(e) => onChangeInput({ crates: Math.max(1, Number(e.target.value) || 1) })}
              className="w-full bg-white border-2 border-slate-300 focus:border-emerald-700 outline-none rounded-2xl px-3.5 py-3 text-lg font-black text-slate-900"
            />
          </label>

          {/* District */}
          <label className="flex flex-col gap-1">
            <span className="text-xs font-extrabold text-slate-700">
              {lang === 'ta' ? 'மாவட்டம்' : 'District'}
            </span>
            <select
              value={district.id}
              onChange={(e) => onChangeDistrict(e.target.value)}
              className="w-full bg-white border-2 border-slate-300 focus:border-emerald-700 outline-none rounded-2xl px-3.5 py-3 text-base font-bold text-slate-900"
            >
              {DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {lang === 'ta' ? d.nameTa : d.name}
                </option>
              ))}
            </select>
          </label>

          {/* Cold Storage Access */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-extrabold text-slate-700">
              {lang === 'ta' ? 'குளிர் சேமிப்பு வசதி உள்ளதா?' : 'Do you have cold storage access?'}
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onChangeInput({ hasColdStoreAccess: true })}
                className={`py-3 rounded-2xl text-sm font-black border-2 flex items-center justify-center gap-1.5 transition ${
                  input.hasColdStoreAccess
                    ? 'bg-sky-700 text-white border-sky-700 shadow'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                <Snowflake className="w-4 h-4" />
                {lang === 'ta' ? 'ஆம்' : 'Yes'}
              </button>
              <button
                type="button"
                onClick={() => onChangeInput({ hasColdStoreAccess: false })}
                className={`py-3 rounded-2xl text-sm font-black border-2 flex items-center justify-center gap-1.5 transition ${
                  !input.hasColdStoreAccess
                    ? 'bg-slate-900 text-white border-slate-900 shadow'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                <Store className="w-4 h-4" />
                {lang === 'ta' ? 'இல்லை' : 'No'}
              </button>
            </div>
          </div>

          {/* Transport Delay */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-xs font-extrabold text-slate-700">
              <span className="inline-flex items-center gap-1">
                <Truck className="w-4 h-4 text-amber-700" />
                {lang === 'ta' ? 'போக்குவரத்து தாமதம்' : 'Transport delay'}
              </span>
              <span className="text-amber-900">{input.transportDelayHours} h</span>
            </div>
            <input
              type="range"
              min={0}
              max={24}
              value={input.transportDelayHours}
              onChange={(e) => onChangeInput({ transportDelayHours: Number(e.target.value) })}
              className="agri-slider"
            />
          </div>

          {/* Expandable More Options */}
          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            className="flex items-center justify-between bg-white/75 border border-slate-300 rounded-2xl px-3.5 py-2.5 text-sm font-extrabold text-slate-800"
          >
            <span className="inline-flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-700" />
              {lang === 'ta' ? 'கூடுதல் அமைப்புகள்' : 'More options'}
            </span>
            {showMore ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showMore && (
            <div className="bg-white/80 border border-slate-200 rounded-2xl p-3.5 flex flex-col gap-3">
              <div>
                <div className="flex justify-between text-xs font-extrabold text-slate-700 mb-1">
                  <span>{lang === 'ta' ? 'வெளி வெப்பம்' : 'Temperature'}</span>
                  <span>{input.ambientTempC}°C</span>
                </div>
                <input
                  type="range"
                  min={18}
                  max={44}
                  value={input.ambientTempC}
                  onChange={(e) => onChangeInput({ ambientTempC: Number(e.target.value) })}
                  className="agri-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-extrabold text-slate-700 mb-1">
                  <span>{lang === 'ta' ? 'ஈரப்பதம்' : 'Humidity'}</span>
                  <span>{input.humidityPct}%</span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={95}
                  value={input.humidityPct}
                  onChange={(e) => onChangeInput({ humidityPct: Number(e.target.value) })}
                  className="agri-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-extrabold text-slate-700 mb-1">
                  <span>{lang === 'ta' ? 'சேமிப்பு நாட்கள்' : 'Storage days'}</span>
                  <span>{input.storageDays} d</span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={10}
                  value={input.storageDays}
                  onChange={(e) => onChangeInput({ storageDays: Number(e.target.value) })}
                  className="agri-slider"
                />
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setStep(2)}
            className="w-full py-4 rounded-2xl bg-[#123526] hover:bg-[#1B533A] text-white text-base font-black shadow-lg flex items-center justify-center gap-2 transition active:scale-[0.98]"
          >
            <span>{lang === 'ta' ? 'முடிவைப் பார்' : 'See advice'}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* ==================== STEP 2: SEE ADVICE (10-SECOND ANSWER) ==================== */}
      {step === 2 && (
        <div className="flex flex-col gap-3">
          {/* ONE Large Recommendation Card */}
          <div className="glass-card-strong border-2 border-emerald-600 rounded-3xl p-5 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 bg-emerald-700 text-white px-3 py-1 rounded-full text-xs font-black">
                {scenarioIcon(forecast.winner.id)}
                <span>{lang === 'ta' ? 'சிறந்த முடிவு' : 'Best option'}</span>
              </div>
              <button
                type="button"
                onClick={handleToggleSpeak}
                className="inline-flex items-center gap-1.5 bg-white border-2 border-slate-300 text-slate-900 px-3 py-1.5 rounded-full text-xs font-extrabold"
              >
                {speaking ? <StopCircle className="w-4 h-4 text-red-600" /> : <Volume2 className="w-4 h-4 text-emerald-700" />}
                <span>{speaking ? (lang === 'ta' ? 'நிறுத்து' : 'Stop') : lang === 'ta' ? 'கேள்' : 'Read aloud'}</span>
              </button>
            </div>

            <div className="text-2xl font-black text-slate-950 leading-tight">
              {forecast.winner.title[lang]}
            </div>

            {/* Money Range: Worst / Likely / Best */}
            <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-3.5 grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="text-[11px] font-bold text-slate-600">
                  {lang === 'ta' ? 'குறைந்தது' : 'Worst'}
                </div>
                <div className="text-sm font-black text-red-800">{fmtINR(forecast.winner.p10Net)}</div>
              </div>
              <div className="border-x border-emerald-200 px-1">
                <div className="text-[11px] font-bold text-emerald-900">
                  {lang === 'ta' ? 'நிகரம்' : 'Likely'}
                </div>
                <div className="text-lg font-black text-emerald-950">{fmtINR(forecast.winner.expectedNet)}</div>
              </div>
              <div>
                <div className="text-[11px] font-bold text-slate-600">
                  {lang === 'ta' ? 'அதிகம்' : 'Best'}
                </div>
                <div className="text-sm font-black text-emerald-800">{fmtINR(forecast.winner.p90Net)}</div>
              </div>
            </div>

            {/* One Clear Reason */}
            <p className="text-sm font-bold text-slate-800 leading-snug">
              {forecast.headlineAdvice[lang]}
            </p>
          </div>

          {/* Weakest Point vs Separate Price Risk */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="glass-card rounded-2xl p-3 flex flex-col gap-1.5">
              <span className="text-[11px] font-extrabold text-slate-600 uppercase">
                {lang === 'ta' ? 'பலவீனமான இடம்' : 'Weakest point'}
              </span>
              <div className="text-base font-black text-slate-900 flex items-center gap-1.5">
                {forecast.weakestPoint === 'storage' ? (
                  <Snowflake className="w-5 h-5 text-sky-700 shrink-0" />
                ) : (
                  <Truck className="w-5 h-5 text-amber-700 shrink-0" />
                )}
                <span>
                  {forecast.weakestPoint === 'storage'
                    ? lang === 'ta'
                      ? 'சேமிப்பு'
                      : 'Storage'
                    : lang === 'ta'
                    ? 'போக்குவரத்து'
                    : 'Transport'}
                </span>
              </div>
              <RiskBadge risk={forecast.topBottleneck.risk} lang={lang} />
              <span className="text-xs font-bold text-slate-700">
                ~{forecast.topBottleneck.lossPct}% {lang === 'ta' ? 'இழப்பு' : 'loss'}
              </span>
            </div>

            <div className="glass-card rounded-2xl p-3 flex flex-col gap-1.5">
              <span className="text-[11px] font-extrabold text-slate-600 uppercase">
                {lang === 'ta' ? 'விலை அபாயம்' : 'Price risk'}
              </span>
              <div className="text-base font-black text-slate-900 flex items-center gap-1.5">
                <TrendingDown className="w-5 h-5 text-red-700 shrink-0" />
                <span>-{forecast.priceRiskPct}%</span>
              </div>
              <RiskBadge risk={forecast.priceRiskLevel} lang={lang} />
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ta' ? 'விலை சரிவு (p10)' : 'Worst drop (p10)'}
              </span>
            </div>
          </div>

          {/* Data Trust Strip: Confidence • Data Date • Demand Trend • Arrivals */}
          <div className="glass-card rounded-2xl p-3.5 grid grid-cols-2 gap-2.5 text-xs font-bold">
            <div className="flex flex-col gap-0.5">
              <span className="text-slate-500">{lang === 'ta' ? 'நம்பிக்கை' : 'Confidence'}</span>
              <span className="text-slate-900 font-black">{confLabel}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-slate-500 inline-flex items-center gap-1">
                <CalendarDays className="w-3.5 h-3.5" />
                {lang === 'ta' ? 'தரவு தேதி' : 'Data date'}
              </span>
              <span className="text-slate-900 font-black">{forecast.dataDate}</span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-slate-500">{lang === 'ta' ? 'தேவை போக்கு' : 'Demand trend'}</span>
              <span className="text-slate-900 font-black inline-flex items-center gap-1">
                {trendMeta.icon}
                {trendMeta.label}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-slate-500">{lang === 'ta' ? 'மண்டி வரத்து' : 'Arrivals'}</span>
              <span className="text-slate-700 font-black">
                {forecast.arrivalsAvailable
                  ? lang === 'ta'
                    ? 'உள்ளது'
                    : 'Available'
                  : lang === 'ta'
                  ? 'கிடைக்கவில்லை'
                  : 'Not available'}
              </span>
            </div>
          </div>

          {/* Quick What-If Controls */}
          <div className="glass-card rounded-2xl p-3.5 flex flex-col gap-2.5">
            <div className="text-xs font-black text-slate-900 inline-flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-emerald-700" />
              {lang === 'ta' ? 'மாற்றி சோதி (What if)' : 'What if? Adjust & watch'}
            </div>
            <div className="grid grid-cols-1 gap-2.5 text-xs font-bold">
              <div>
                <div className="flex justify-between text-slate-700 mb-1">
                  <span>{lang === 'ta' ? 'தாமதம்' : 'Transport delay'}</span>
                  <span>{input.transportDelayHours} h</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={input.transportDelayHours}
                  onChange={(e) => onChangeInput({ transportDelayHours: Number(e.target.value) })}
                  className="agri-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-slate-700 mb-1">
                  <span>{lang === 'ta' ? 'சேமிப்பு நாட்கள்' : 'Storage days'}</span>
                  <span>{input.storageDays} d</span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={10}
                  value={input.storageDays}
                  onChange={(e) => onChangeInput({ storageDays: Number(e.target.value) })}
                  className="agri-slider"
                />
              </div>
              <div>
                <div className="flex justify-between text-slate-700 mb-1">
                  <span>{lang === 'ta' ? 'வெப்பம்' : 'Temperature'}</span>
                  <span>{input.ambientTempC}°C</span>
                </div>
                <input
                  type="range"
                  min={18}
                  max={44}
                  value={input.ambientTempC}
                  onChange={(e) => onChangeInput({ ambientTempC: Number(e.target.value) })}
                  className="agri-slider"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="py-3.5 rounded-2xl bg-white border-2 border-slate-300 text-slate-900 text-sm font-black flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              {lang === 'ta' ? 'பின்' : 'Back'}
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="py-3.5 rounded-2xl bg-[#123526] text-white text-sm font-black flex items-center justify-center gap-1.5 shadow-lg"
            >
              <span>{lang === 'ta' ? 'ஒப்பிடு' : 'Compare all 4'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== STEP 3: COMPARE ALL 4 OPTIONS ==================== */}
      {step === 3 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-black text-slate-900">
              {lang === 'ta' ? 'எல்லா 4 வழிகள் (லாப வரிசை)' : 'Compare options (by money)'}
            </h2>
            <span className="text-xs font-bold text-slate-700">
              {crop.emoji} {forecast.totalKg} kg
            </span>
          </div>

          {sortedScenarios.map((s) => {
            const showWhy = openWhyId === s.id;
            return (
              <div
                key={s.id}
                className={`rounded-3xl p-4 flex flex-col gap-2.5 ${
                  s.recommended
                    ? 'glass-card-strong border-2 border-emerald-600'
                    : !s.available
                    ? 'glass-card opacity-75 border border-slate-300'
                    : s.avoid
                    ? 'glass-card-strong border-2 border-red-400'
                    : 'glass-card border border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {scenarioIcon(s.id)}
                    <div className="min-w-0">
                      <div className="text-base font-black text-slate-950 truncate">
                        {s.title[lang]}
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                        {s.recommended && (
                          <span className="text-[10px] font-black bg-emerald-700 text-white px-2 py-0.5 rounded-full">
                            ★ {lang === 'ta' ? 'சிறந்தது' : 'BEST'}
                          </span>
                        )}
                        {!s.available && (
                          <span className="text-[10px] font-black bg-slate-700 text-white px-2 py-0.5 rounded-full">
                            {lang === 'ta' ? 'கிடைக்கவில்லை' : 'NOT AVAILABLE'}
                          </span>
                        )}
                        {s.avoid && (
                          <span className="text-[10px] font-black bg-red-700 text-white px-2 py-0.5 rounded-full">
                            ⚠ {lang === 'ta' ? 'தவிர்க்கவும்' : 'HIGH LOSS'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-lg font-black text-slate-950">{fmtINR(s.expectedNet)}</div>
                    <div className="text-[11px] font-bold text-slate-600">
                      {fmtINR(s.p10Net)} – {fmtINR(s.p90Net)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <RiskBadge risk={s.risk} lang={lang} />
                  <span className="text-xs font-extrabold text-slate-800">
                    {lang === 'ta' ? `இழப்பு: ${s.lostKg} கிலோ (${s.lossPct}%)` : `Lost: ${s.lostKg} kg (${s.lossPct}%)`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setOpenWhyId(showWhy ? null : s.id)}
                    className="inline-flex items-center gap-1 bg-white border-2 border-slate-300 text-slate-900 text-xs font-black px-3 py-1.5 rounded-full"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-emerald-700" />
                    <span>{lang === 'ta' ? 'ஏன்?' : 'Why?'}</span>
                  </button>
                </div>

                {showWhy && (
                  <div className="bg-white/90 border border-slate-300 rounded-2xl p-3 flex flex-col gap-1 text-xs font-bold text-slate-800">
                    <p className="text-slate-900 font-extrabold mb-1">{s.reason[lang]}</p>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{lang === 'ta' ? 'விலை' : 'Price used'}</span>
                      <span className="text-right">{s.priceUsedLabel}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{lang === 'ta' ? 'மொத்த வருமானம்' : 'Gross'}</span>
                      <span>{fmtINR(s.grossRevenue)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{lang === 'ta' ? 'சேமிப்பு செலவு' : 'Storage cost'}</span>
                      <span>-{fmtINR(s.storageCost)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{lang === 'ta' ? 'போக்குவரத்து' : 'Transport cost'}</span>
                      <span>-{fmtINR(s.transportCost)}</span>
                    </div>
                    {s.downsideRiskAmount < 0 && (
                      <div className="flex justify-between text-red-800">
                        <span>{lang === 'ta' ? 'விலை சரிந்தால்' : 'If prices fall (p10)'}</span>
                        <span>{fmtINR(s.downsideRiskAmount)}</span>
                      </div>
                    )}
                    <div className="text-[11px] text-slate-600 border-t border-slate-200 pt-1 mt-1">
                      {forecast.mlNote}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Real Price Range Chart + Honest Arrivals Notice */}
          <div className="glass-card-strong rounded-3xl p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-sm font-black text-slate-900">
                {lang === 'ta' ? 'விலை & அபாய வரம்பு (₹/kg)' : 'Price range chart (₹/kg)'}
              </div>
              <span className="text-[11px] font-extrabold bg-slate-200 text-slate-800 px-2.5 py-0.5 rounded-full">
                {lang === 'ta' ? 'வரத்து: கிடைக்கவில்லை' : 'Arrivals: Not available'}
              </span>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={forecast.priceFan} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis domain={['dataMin - 2', 'dataMax + 2']} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <ReferenceLine x="Today" stroke="#334155" strokeDasharray="3 3" />
                  <Area type="monotone" dataKey="p90" name="Best (p90)" stroke="#059669" fill="#BBF7D0" fillOpacity={0.6} />
                  <Area type="monotone" dataKey="p10" name="Worst (p10)" stroke="#B45309" fill="#FFFFFF" fillOpacity={1} />
                  <Line type="monotone" dataKey="p50" name="Likely (p50)" stroke="#123526" strokeWidth={2.5} dot={{ r: 2.5 }} />
                  <Line type="monotone" dataKey="actual" name="Real Past" stroke="#1E293B" strokeWidth={2.5} dot={{ r: 3 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] font-bold text-slate-600">
              {forecast.priceSourceLabel} • {lang === 'ta' ? 'தரவு தேதி' : 'Data date'}: {forecast.dataDate} • {confLabel}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setStep(2)}
            className="w-full py-3.5 rounded-2xl bg-white border-2 border-slate-300 text-slate-900 text-sm font-black flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            {lang === 'ta' ? 'முடிவுக்கு திரும்பு' : 'Back to advice'}
          </button>
        </div>
      )}
    </div>
  );
};
