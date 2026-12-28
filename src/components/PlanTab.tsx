import React, { useState } from 'react';
import {
  Volume2,
  Square,
  MessageCircle,
  Phone,
  BookmarkCheck,
  Minus,
  Plus,
  AlertTriangle,
  Snowflake,
  SlidersHorizontal,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  ReferenceLine,
} from 'recharts';
import {
  CropId,
  DistrictInfo,
  ForecastOutput,
  HarvestInput,
  Language,
  MarketNode,
  ViewMode,
  WeatherForecastBundle,
} from '../types';
import { CROP_LIST, CROPS } from '../data/agriData';
import { UI_TEXT } from '../i18n';
import { speakText, stopSpeaking } from '../services/speech';
import { ProduceArtwork } from './ProduceArtwork';
import { WeatherForecastCard } from './WeatherForecastCard';
import { MlBackendCard } from './MlBackendCard';
import { tCategory, tRisk, tSeason } from '../utils/i18nHelpers';
import {
  HarvestScene,
  PackingScene,
  TransitTruckScene,
  ColdStorageScene,
  AmbientHeatScene,
  MandiMarketScene,
} from './AgriIllustrations';

interface PlanTabProps {
  input: HarvestInput;
  onChangeInput: (patch: Partial<HarvestInput>) => void;
  forecast: ForecastOutput;
  district: DistrictInfo;
  weather7d: WeatherForecastBundle | null;
  marketNodes: MarketNode[];
  lang: Language;
  viewMode: ViewMode;
  onToggleMode: (mode: ViewMode) => void;
  onSavePlan: () => void;
  justSaved: boolean;
  activeLiveMandiKg?: number | null;
  onSelectCropDistrict: (cropId: CropId, districtId: string) => void;
}

export const PlanTab: React.FC<PlanTabProps> = ({
  input,
  onChangeInput,
  forecast,
  district,
  weather7d,
  marketNodes,
  lang,
  viewMode,
  onToggleMode,
  onSavePlan,
  justSaved,
  activeLiveMandiKg = null,
  onSelectCropDistrict,
}) => {
  const t = UI_TEXT[lang];
  const crop = CROPS[input.cropId];
  const [speaking, setSpeaking] = useState(false);

  const coldStore = marketNodes.find((n) => n.type === 'cold_storage');

  const handleToggleSpeak = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    } else {
      setSpeaking(true);
      speakText(forecast.voiceScript[lang], lang, () => setSpeaking(false));
    }
  };

  const handleShareWhatsapp = () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(forecast.whatsappText)}`,
      '_blank',
      'noopener'
    );
  };

  const barData = forecast.scenarios.map((s) => ({
    name:
      lang === 'ta'
        ? s.id === 'sell_today'
          ? 'இன்று'
          : s.id === 'store_ambient'
          ? 'வெளி'
          : s.id === 'cold_store'
          ? 'குளிர்'
          : 'நகரம்'
        : s.id === 'sell_today'
        ? 'Today'
        : s.id === 'store_ambient'
        ? 'Outside'
        : s.id === 'cold_store'
        ? 'Cold'
        : 'City',
    net: s.expectedNet,
    p10: s.p10Net,
    p90: s.p90Net,
    fill: s.recommended ? '#059669' : s.avoid ? '#DC2626' : s.id === 'ship_city' ? '#0F766E' : '#64748B',
  }));

  const categoryShelfData = CROP_LIST.filter((c) => c.category === crop.category)
    .slice(0, 6)
    .map((c) => ({
      name: (lang === 'ta' ? c.name.ta : c.name.en).split(' ')[0],
      ambient: c.shelfLifeAmbientDays,
      cold: c.shelfLifeColdDays,
    }));

  const priceFanData = forecast.priceFan.map((p) => ({
    ...p,
    band: p.p10 !== undefined && p.p90 !== undefined ? [p.p10, p.p90] : undefined,
  }));

  return (
    <div className="flex flex-col gap-3.5 pb-4">
      {/* Compact Harvest Quick Entry */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm flex flex-col gap-3">
        {/* Selected Crop Studio Card + Quick Category Picker */}
        <div className="flex items-center gap-3 bg-[#F6F9F3] rounded-2xl p-2 border border-[#DCE6D5]">
          <div className="w-16 h-12 rounded-xl bg-white border border-slate-100 flex items-center justify-center shrink-0 overflow-hidden p-0.5">
            <ProduceArtwork cropId={input.cropId} className="w-full h-full" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[10px] font-bold uppercase text-[#557A46]">
              {tCategory(crop.category, lang)} • {tSeason(crop.season, lang)}
            </div>
            <div className="text-sm font-black text-slate-900 truncate">
              {crop.name[lang]}
            </div>
            <div className="text-[10.5px] font-semibold text-slate-500">
              {lang === 'ta' ? (
                <>
                  வெளி {crop.shelfLifeAmbientDays}நாள் →{' '}
                  <strong className="text-sky-700">குளிர் {crop.shelfLifeColdDays}நாள்</strong>
                </>
              ) : (
                <>
                  {crop.shelfLifeAmbientDays}d ambient →{' '}
                  <strong className="text-sky-700">{crop.shelfLifeColdDays}d cold</strong>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Crop Pills */}
        <div>
          <div className="text-[11px] font-bold text-slate-500 uppercase mb-1.5">
            {t.selectCrop} ({CROP_LIST.length})
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {CROP_LIST.map((c) => {
              const active = c.id === input.cropId;
              return (
                <button
                  key={c.id}
                  onClick={() => onChangeInput({ cropId: c.id as CropId })}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border-2 transition ${
                    active
                      ? 'bg-[#123526] text-white border-[#123526] shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
                  }`}
                >
                  <span>{c.emoji}</span>
                  <span>{c.name[lang]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quantity in Crates + Cold Store Toggle */}
        <div className="grid grid-cols-[1fr_auto] gap-2.5 items-end">
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase mb-1">
              {t.howManyCrates}{' '}
              <span className="text-emerald-700 font-extrabold">
                ({forecast.totalKg.toLocaleString('en-IN')} kg)
              </span>
            </div>
            <div className="flex items-center bg-slate-100 rounded-2xl p-1 border border-slate-200">
              <button
                onClick={() => onChangeInput({ crates: Math.max(5, input.crates - 10) })}
                className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-slate-900 active:scale-95"
              >
                <Minus className="w-4 h-4" />
              </button>
              <div className="flex-1 text-center">
                <span className="text-lg font-black text-slate-900">{input.crates}</span>{' '}
                <span className="text-xs font-bold text-slate-500">
                  {crop.unitLabel[lang]}
                </span>
              </div>
              <button
                onClick={() => onChangeInput({ crates: Math.min(500, input.crates + 10) })}
                className="w-10 h-10 rounded-xl bg-[#1B5E3F] text-white shadow-sm flex items-center justify-center active:scale-95"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <button
            onClick={() => onChangeInput({ hasColdStoreAccess: !input.hasColdStoreAccess })}
            className={`h-[48px] px-3 rounded-2xl border-2 text-xs font-extrabold flex items-center gap-1.5 transition ${
              input.hasColdStoreAccess
                ? 'bg-sky-50 border-sky-500 text-sky-900'
                : 'bg-slate-50 border-slate-200 text-slate-500'
            }`}
          >
            <Snowflake className="w-4 h-4" />
            <span>
              {input.hasColdStoreAccess
                ? lang === 'ta'
                  ? 'குளிர் ✓'
                  : 'Cold ✓'
                : lang === 'ta'
                ? 'இல்லை'
                : 'No Cold'}
            </span>
          </button>
        </div>

        {/* Transit Delay quick slider */}
        <div>
          <div className="flex justify-between text-[11px] font-bold mb-1">
            <span className="text-slate-500 uppercase">{t.transitDelay}</span>
            <span
              className={
                input.transportDelayHours >= 12
                  ? 'text-red-600 font-extrabold'
                  : input.transportDelayHours >= 6
                  ? 'text-amber-600 font-extrabold'
                  : 'text-emerald-700 font-extrabold'
              }
            >
              {input.transportDelayHours} {lang === 'ta' ? 'மணி' : 'hrs'}
              {input.transportDelayHours >= 12
                ? lang === 'ta'
                  ? ' (அதிக அழுகல் அபாயம்!)'
                  : ' (High Rot Risk!)'
                : ''}
            </span>
          </div>
          <input
            type="range"
            min={2}
            max={24}
            value={input.transportDelayHours}
            onChange={(e) => onChangeInput({ transportDelayHours: Number(e.target.value) })}
            className="agri-slider"
          />
        </div>
      </div>

      {/* Mode Switch Reminder */}
      <div className="flex items-center justify-between bg-emerald-950/5 rounded-2xl p-1 border border-emerald-900/10">
        <button
          onClick={() => onToggleMode('farmer')}
          className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition ${
            viewMode === 'farmer'
              ? 'bg-white text-emerald-950 shadow-sm'
              : 'text-slate-600'
          }`}
        >
          🌾 {t.farmerMode} ({lang === 'ta' ? 'எளிய முறை' : 'Simple 5-sec'})
        </button>
        <button
          onClick={() => onToggleMode('expert')}
          className={`flex-1 py-2 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1 ${
            viewMode === 'expert'
              ? 'bg-[#123526] text-white shadow-sm'
              : 'text-slate-600'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          {t.expertMode} ({lang === 'ta' ? 'சார்ட் + AI' : 'Charts + AI'})
        </button>
      </div>

      {/* ==================== FARMER MODE ==================== */}
      {viewMode === 'farmer' ? (
        <div className="flex flex-col gap-3">
          {/* HERO RECOMMENDATION CARD */}
          <div className="bg-gradient-to-br from-[#065F46] to-[#10B981] text-white rounded-3xl p-4.5 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 bg-white/20 border border-white/30 text-[10.5px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                <Sparkles className="w-3 h-3 text-amber-300" />
                {t.recommended}
              </span>
              <button
                onClick={handleToggleSpeak}
                className="inline-flex items-center gap-1.5 bg-white text-emerald-950 text-xs font-extrabold px-3 py-1.5 rounded-full shadow-sm active:scale-95 transition"
              >
                {speaking ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-red-600 text-red-600" />
                    {t.stopAudio}
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 text-emerald-700" />
                    {t.listenAdvice}
                  </>
                )}
              </button>
            </div>

            <h3 className="text-xl font-black mt-2.5 leading-tight">
              {forecast.winner.title[lang]}
            </h3>
            <p className="text-xs text-emerald-50 font-medium mt-1 leading-relaxed">
              {forecast.headlineAdvice[lang]}
            </p>

            {/* Plain-Language Money Range (No Jargon!) */}
            <div className="grid grid-cols-3 gap-2 mt-3.5">
              <div className="bg-white/15 rounded-xl p-2 text-center">
                <div className="text-[10px] text-emerald-100 font-bold">{t.worstCase}</div>
                <div className="text-sm font-black">
                  ₹{Math.round(forecast.winner.p10Net / 100) * 100 >= 1000 ? `${Math.round(forecast.winner.p10Net / 1000)}k` : forecast.winner.p10Net}
                </div>
              </div>
              <div className="bg-amber-400 text-slate-950 rounded-xl p-2 text-center shadow-sm">
                <div className="text-[10px] font-extrabold">{t.expected}</div>
                <div className="text-base font-black">
                  ₹{forecast.winner.expectedNet.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="bg-white/15 rounded-xl p-2 text-center">
                <div className="text-[10px] text-emerald-100 font-bold">{t.bestCase}</div>
                <div className="text-sm font-black">
                  ₹{Math.round(forecast.winner.p90Net / 1000)}k
                </div>
              </div>
            </div>

            {/* One-tap Actions */}
            <div className="grid grid-cols-3 gap-2 mt-3.5">
              <button
                onClick={handleShareWhatsapp}
                className="bg-[#25D366] text-slate-950 py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 shadow-sm active:scale-95 transition"
              >
                <MessageCircle className="w-4 h-4" />
                {t.shareWhatsapp}
              </button>
              <a
                href={`tel:${(coldStore?.phone ?? '+919443077812').replace(/\s/g, '')}`}
                className="bg-white text-slate-900 py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 shadow-sm active:scale-95 transition"
              >
                <Phone className="w-3.5 h-3.5" />
                {t.callNow}
              </a>
              <button
                onClick={onSavePlan}
                className={`py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1 border border-white/40 transition ${
                  justSaved ? 'bg-amber-300 text-slate-950' : 'bg-white/18 text-white'
                }`}
              >
                {justSaved ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    {t.saved}
                  </>
                ) : (
                  <>
                    <BookmarkCheck className="w-4 h-4" />
                    {t.savePlan}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Biggest Risk Alert Pill */}
          <div className="bg-red-50 border border-red-200 rounded-2xl p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="text-xs">
              <div className="font-extrabold text-red-900">
                {lang === 'ta' ? 'முக்கிய எச்சரிக்கை:' : 'Watch This Weak Point:'}{' '}
                {forecast.topBottleneck.label[lang]} ({forecast.topBottleneck.lossPct}%{' '}
                {lang === 'ta' ? 'அபாயம்' : 'risk'})
              </div>
              <div className="text-red-700 font-medium">
                {forecast.topBottleneck.detail[lang]}
              </div>
            </div>
          </div>

          {/* Quick Visual Profit Chart right inside Farmer Mode! */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-extrabold text-slate-900">
                {lang === 'ta' ? 'எளிய லாப ஒப்பீடு (₹)' : 'Visual Profit Chart (₹)'}
              </span>
              <button
                onClick={() => onToggleMode('expert')}
                className="text-[10.5px] font-extrabold text-emerald-700 hover:underline"
              >
                {lang === 'ta' ? 'முழு சார்ட் →' : 'Full Charts →'}
              </button>
            </div>
            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 6, right: 6, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 700 }} />
                  <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Net Profit']} />
                  <Bar dataKey="net" radius={[8, 8, 0, 0]}>
                    {barData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Traffic-Light Comparison Cards with Process Illustrations */}
          <div className="flex flex-col gap-2.5">
            {forecast.scenarios.map((s) => (
              <div
                key={s.id}
                className={`rounded-2xl p-3 border-2 transition ${
                  s.recommended
                    ? 'bg-emerald-50 border-emerald-500 shadow-sm'
                    : s.avoid
                    ? 'bg-red-50 border-red-300'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="shrink-0">
                      {s.id === 'cold_store' && <ColdStorageScene className="w-12 h-12" />}
                      {s.id === 'store_ambient' && <AmbientHeatScene className="w-12 h-12" />}
                      {s.id === 'sell_today' && <MandiMarketScene className="w-12 h-12" />}
                      {s.id === 'ship_city' && <TransitTruckScene className="w-12 h-12" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[14px] font-extrabold text-slate-900">
                          {s.title[lang]}
                        </span>
                        {s.recommended && (
                          <span className="text-[9.5px] font-extrabold bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                            ★ {t.recommended}
                          </span>
                        )}
                        {s.avoid && (
                          <span className="text-[9.5px] font-extrabold bg-red-600 text-white px-2 py-0.5 rounded-full">
                            {t.avoid}
                          </span>
                        )}
                        {s.id === 'sell_today' && !s.recommended && (
                          <span className="text-[9.5px] font-extrabold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                            {t.safeCash}
                          </span>
                        )}
                      </div>
                      <p className="text-[11.5px] text-slate-600 mt-0.5 font-medium leading-snug">
                        {s.reason[lang]}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`text-lg font-black ${
                        s.recommended
                          ? 'text-emerald-800'
                          : s.avoid
                          ? 'text-red-700'
                          : 'text-slate-900'
                      }`}
                    >
                      ₹{s.expectedNet.toLocaleString('en-IN')}
                    </div>
                    {s.id !== 'sell_today' && (
                      <div
                        className={`text-[11px] font-extrabold ${
                          s.deltaVsToday >= 0 ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {s.deltaVsToday >= 0 ? '+' : ''}₹
                        {s.deltaVsToday.toLocaleString('en-IN')}
                      </div>
                    )}
                  </div>
                </div>

                {/* Plain crate loss bar */}
                <div className="mt-2.5 flex items-center justify-between text-[11px] font-bold text-slate-600">
                  <span>
                    {lang === 'ta'
                      ? `அழுகல்: ~${s.lostCrates} ${crop.unitLabel.ta} (${s.lossPct}%)`
                      : `Spoilage: ~${s.lostCrates} ${crop.unitLabel.en} lost (${s.lossPct}%)`}
                  </span>
                  <span
                    className={`uppercase text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
                      s.risk === 'high'
                        ? 'bg-red-100 text-red-800'
                        : s.risk === 'medium'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {tRisk(s.risk, lang)} {lang === 'ta' ? 'அபாயம்' : 'risk'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* ==================== EXPERT / FPO MODE ==================== */
        <div className="flex flex-col gap-3.5">
          <div className="bg-slate-900 text-white rounded-3xl p-4 shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold">{t.expertHeading}</h3>
                <p className="text-[11px] text-slate-300 mt-0.5">{t.expertSub}</p>
              </div>
              <TrendingUp className="w-6 h-6 text-emerald-400 shrink-0" />
            </div>

            {/* Live Interactive Sliders */}
            <div className="grid grid-cols-2 gap-3 mt-3.5 text-xs">
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span className="text-slate-300">{lang === 'ta' ? 'வெளி வெப்பம்' : 'Ambient Temp'}</span>
                  <span className="text-amber-300">{input.ambientTempC}°C</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={44}
                  value={input.ambientTempC}
                  onChange={(e) => onChangeInput({ ambientTempC: Number(e.target.value) })}
                  className="agri-slider"
                />
              </div>
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span className="text-slate-300">{lang === 'ta' ? 'ஈரப்பதம்' : 'Humidity'}</span>
                  <span className="text-sky-300">{input.humidityPct}%</span>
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
                <div className="flex justify-between font-bold mb-1">
                  <span className="text-slate-300">{lang === 'ta' ? 'வரத்து அதிகரிப்பு' : 'Arrival Surge'}</span>
                  <span className={input.arrivalSurgePct > 10 ? 'text-red-300' : 'text-emerald-300'}>
                    {input.arrivalSurgePct >= 0 ? '+' : ''}
                    {input.arrivalSurgePct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={-20}
                  max={40}
                  value={input.arrivalSurgePct}
                  onChange={(e) => onChangeInput({ arrivalSurgePct: Number(e.target.value) })}
                  className="agri-slider"
                />
              </div>
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span className="text-slate-300">{lang === 'ta' ? 'சேமிப்பு நாட்கள்' : 'Hold Window'}</span>
                  <span className="text-emerald-300">
                    {input.storageDays} {lang === 'ta' ? 'நாள்' : 'days'}
                  </span>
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
          </div>

          {/* Price Forecast (All 64 Crops x 38 TN Districts) + Live FastAPI ML Backend */}
          <MlBackendCard
            lang={lang}
            activeCropId={input.cropId}
            activeDistrictId={district.id}
            activeLiveMandiKg={activeLiveMandiKg}
            onSelectCropDistrict={onSelectCropDistrict}
          />

          {/* 7-Day Weather Forecast Risk Chart & Dispatch Alert */}
          {weather7d && (
            <WeatherForecastCard
              bundle={weather7d}
              districtName={lang === 'ta' ? district.nameTa : district.name}
              lang={lang}
              showChart={true}
            />
          )}

          {/* Bottleneck Pipeline */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm">
            <div className="text-xs font-extrabold text-slate-900 uppercase tracking-wide mb-2.5">
              {t.bottleneckTitle}
            </div>
            <div className="flex items-stretch gap-1.5 overflow-x-auto pb-1">
              {forecast.bottlenecks.map((stage, idx) => (
                <React.Fragment key={stage.id}>
                  <div
                    className={`min-w-[88px] flex-1 rounded-xl p-2 text-center border-2 flex flex-col items-center gap-1 ${
                      stage.risk === 'high'
                        ? 'bg-red-50 border-red-400'
                        : stage.risk === 'medium'
                        ? 'bg-amber-50 border-amber-400'
                        : 'bg-emerald-50 border-emerald-200'
                    }`}
                  >
                    {stage.id === 'harvest' && <HarvestScene className="w-10 h-10" />}
                    {stage.id === 'packing' && <PackingScene className="w-10 h-10" />}
                    {stage.id === 'transit' && <TransitTruckScene className="w-10 h-10" />}
                    {stage.id === 'storage' && <AmbientHeatScene className="w-10 h-10" />}
                    {stage.id === 'market' && <MandiMarketScene className="w-10 h-10" />}
                    <div className="text-[10.5px] font-extrabold text-slate-900">
                      {stage.label[lang]}
                    </div>
                    <div
                      className={`text-sm font-black leading-none ${
                        stage.risk === 'high'
                          ? 'text-red-700'
                          : stage.risk === 'medium'
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      -{stage.lossPct}%
                    </div>
                    <div className="text-[9px] text-slate-500 font-bold leading-tight">
                      {tRisk(stage.risk, lang)}
                    </div>
                  </div>
                  {idx < forecast.bottlenecks.length - 1 && (
                    <div className="flex items-center text-slate-400 shrink-0">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Chart A: Spoilage Decay Curve */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-extrabold text-slate-900">
                {t.spoilageChartTitle}
              </div>
              <div className="flex gap-2 text-[10px] font-bold">
                <span className="text-emerald-700">
                  ● {lang === 'ta' ? 'குளிர்' : 'Cold'} ({crop.idealTempC}°C)
                </span>
                <span className="text-red-600">
                  ● {lang === 'ta' ? 'வெளி' : 'Ambient'} ({input.ambientTempC}°C)
                </span>
              </div>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={forecast.spoilageCurve} margin={{ top: 5, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis domain={[30, 100]} tick={{ fontSize: 10 }} unit="%" />
                  <Tooltip formatter={(val) => [`${val}%`, 'Sellable']} />
                  <Line type="monotone" dataKey="coldPct" name="Cold Storage" stroke="#059669" strokeWidth={3} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="ambientPct" name="Ambient Heat" stroke="#DC2626" strokeWidth={3} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart B: Price-Risk Fan Chart (P10 / P50 / P90) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-extrabold text-slate-900">
                {t.priceChartTitle}
              </div>
              <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
                P10–P90 Band
              </span>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={priceFanData} margin={{ top: 5, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                  <YAxis domain={['dataMin - 2', 'dataMax + 2']} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <ReferenceLine x="Today" stroke="#475569" strokeDasharray="3 3" />
                  <Area type="monotone" dataKey="p90" name="P90 Best (₹/kg)" stroke="#14B8A6" fill="#CCFBF1" fillOpacity={0.75} strokeDasharray="4 2" />
                  <Area type="monotone" dataKey="p10" name="P10 Worst (₹/kg)" stroke="#D97706" fill="#FFFFFF" fillOpacity={1} strokeDasharray="4 2" />
                  <Line type="monotone" dataKey="p50" name="P50 Expected" stroke="#0F766E" strokeWidth={3} dot={{ r: 2.5 }} />
                  <Line type="monotone" dataKey="actual" name="Actual Past" stroke="#1E293B" strokeWidth={2.5} dot={{ r: 2.5 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart C: Net Profit Comparison */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm">
            <div className="text-xs font-extrabold text-slate-900 mb-2">
              {t.scenarioChartTitle}
            </div>
            <div className="h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 5, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 700 }} />
                  <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Expected Net']} />
                  <Bar dataKey="net" radius={[8, 8, 0, 0]}>
                    {barData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-center font-bold text-emerald-800 mt-1.5">
              {lang === 'ta' ? 'சிறந்தது:' : 'Winner:'} {forecast.winner.title[lang]} — ₹
              {forecast.winner.expectedNet.toLocaleString('en-IN')} (
              {lang === 'ta' ? district.nameTa : district.name})
            </p>
          </div>

          {/* Chart D: Category Shelf-Life Boost (Ambient vs Cold Storage Days) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-extrabold text-slate-900 capitalize">
                {lang === 'ta'
                  ? `${tCategory(crop.category, lang)} ஆயுள் ஒப்பீடு (நாட்கள்)`
                  : `${crop.category} Shelf-Life Boost (Days)`}
              </div>
              <div className="flex gap-2 text-[10px] font-bold">
                <span className="text-amber-600">● {lang === 'ta' ? 'வெளி' : 'Ambient'}</span>
                <span className="text-sky-600">● {lang === 'ta' ? 'குளிர்' : 'Cold Store'}</span>
              </div>
            </div>
            <div className="h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryShelfData} margin={{ top: 5, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 700 }} />
                  <YAxis tick={{ fontSize: 10 }} unit="d" />
                  <Tooltip />
                  <Bar dataKey="ambient" name="Ambient Days" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="cold" name="Cold Days" fill="#0284C7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
