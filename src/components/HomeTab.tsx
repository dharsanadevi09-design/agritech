import React from 'react';
import {
  ThermometerSun,
  Droplets,
  TrendingUp,
  MapPin,
  Users,
  Volume2,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  Calculator,
  Sparkles,
} from 'lucide-react';
import {
  AppTab,
  DistrictInfo,
  FarmerProfile,
  ForecastOutput,
  Language,
  SaleHistoryItem,
  WeatherLive,
} from '../types';
import { CROPS } from '../data/agriData';
import { UI_TEXT } from '../i18n';
import { speakText } from '../services/speech';

interface HomeTabProps {
  farmer: FarmerProfile;
  district: DistrictInfo;
  weather: WeatherLive;
  forecast: ForecastOutput;
  history: SaleHistoryItem[];
  lang: Language;
  onNavigate: (tab: AppTab) => void;
  onOpenVoice: () => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  farmer,
  district,
  weather,
  forecast,
  history,
  lang,
  onNavigate,
  onOpenVoice,
}) => {
  const t = UI_TEXT[lang];
  const crop = CROPS[farmer.mainCrop];
  const totalSaved = history.reduce((acc, h) => acc + h.savedAmount, 0);
  const heatHigh = weather.tempC >= 32;

  const handleGreetSpeak = () => {
    const msg =
      lang === 'ta'
        ? `வணக்கம் ${farmer.name}. ${district.nameTa} வெப்பம் ${weather.tempC} டிகிரி. ${forecast.headlineAdvice.ta}`
        : `Welcome ${farmer.name}. Today in ${district.name}, temperature is ${weather.tempC} degrees. ${forecast.headlineAdvice.en}`;
    speakText(msg, lang);
  };

  return (
    <div className="flex flex-col gap-3.5 pb-4">
      {/* Greeting & Savings Hero */}
      <div className="bg-gradient-to-br from-[#123526] via-[#1B533A] to-[#2D6A4F] rounded-3xl p-4.5 text-white shadow-lg relative overflow-hidden">
        <div className="absolute -right-6 -top-8 w-32 h-32 rounded-full bg-emerald-400/15" />
        <div className="flex items-start justify-between relative z-10">
          <div>
            <p className="text-xs text-emerald-200 font-semibold flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              {lang === 'ta' ? district.nameTa : district.name}
            </p>
            <h2 className="text-2xl font-extrabold mt-0.5 tracking-tight">
              {t.vanakkam}, {farmer.name}!
            </h2>
          </div>
          <button
            onClick={handleGreetSpeak}
            className="flex items-center gap-1.5 bg-white/18 hover:bg-white/28 border border-white/25 rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95"
          >
            <Volume2 className="w-4 h-4 text-amber-300" />
            {t.listenAdvice}
          </button>
        </div>

        {/* Season Savings Banner */}
        <div className="mt-4 bg-white/12 border border-white/20 rounded-2xl p-3 flex items-center justify-between relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400 flex items-center justify-center text-slate-950">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[11px] text-emerald-100 font-semibold">
                {t.seasonSaved}
              </div>
              <div className="text-xl font-black text-amber-300 leading-tight">
                ₹{totalSaved.toLocaleString('en-IN')}
              </div>
            </div>
          </div>
          <span className="text-[11px] font-bold bg-emerald-400/25 border border-emerald-300/40 px-2.5 py-1 rounded-full text-emerald-100">
            {history.length} plans
          </span>
        </div>
      </div>

      {/* Live Weather + Heat Spoilage Alert */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
              heatHigh ? 'bg-amber-100 text-amber-700' : 'bg-sky-100 text-sky-700'
            }`}
          >
            <ThermometerSun className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-black text-slate-900">{weather.tempC}°C</span>
              <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-sky-600" />
                {weather.humidityPct}%
              </span>
            </div>
            <div className="text-[11px] font-semibold text-slate-500">
              {weather.source === 'live' ? t.liveWeather : t.cachedWeather} • {weather.updatedAt}
            </div>
          </div>
        </div>
        <div
          className={`text-right rounded-xl px-2.5 py-1.5 border ${
            heatHigh
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <div className="text-[10px] font-extrabold uppercase flex items-center justify-end gap-1">
            {heatHigh && <AlertTriangle className="w-3 h-3" />}
            {heatHigh ? 'Heat Risk' : 'Normal'}
          </div>
          <div className="text-[11px] font-bold">
            {heatHigh ? 'Fast rot warning' : 'Low rot speed'}
          </div>
        </div>
      </div>

      {/* Live Quick Recommendation Teaser */}
      <button
        onClick={() => onNavigate('plan')}
        className="w-full text-left bg-emerald-50 border-2 border-emerald-500/70 hover:border-emerald-600 rounded-2xl p-3.5 shadow-sm transition active:scale-[0.99]"
      >
        <div className="flex items-center justify-between mb-1">
          <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold uppercase tracking-wider bg-emerald-600 text-white px-2.5 py-0.5 rounded-full">
            <Sparkles className="w-3 h-3" />
            Today’s Smart Call • {crop.emoji} {crop.name[lang]}
          </span>
          <ArrowRight className="w-4 h-4 text-emerald-700" />
        </div>
        <p className="text-sm font-extrabold text-emerald-950 leading-snug">
          {forecast.headlineAdvice[lang]}
        </p>
      </button>

      {/* 3 Big Farmer Action Cards */}
      <div className="flex flex-col gap-2.5">
        <button
          onClick={() => onNavigate('plan')}
          className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-500 p-4 flex items-center justify-between shadow-sm active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3.5 text-left">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <Calculator className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[15px] font-extrabold text-slate-900">
                {t.checkHarvest}
              </div>
              <div className="text-xs text-slate-500 font-medium">
                {t.checkHarvestSub}
              </div>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400" />
        </button>

        <button
          onClick={() => onNavigate('map')}
          className="bg-white rounded-2xl border border-slate-200 hover:border-teal-500 p-4 flex items-center justify-between shadow-sm active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3.5 text-left">
            <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center shrink-0">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[15px] font-extrabold text-slate-900">
                {t.openMap}
              </div>
              <div className="text-xs text-slate-500 font-medium">
                {t.openMapSub}
              </div>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400" />
        </button>

        <button
          onClick={() => onNavigate('match')}
          className="bg-white rounded-2xl border border-slate-200 hover:border-amber-500 p-4 flex items-center justify-between shadow-sm active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3.5 text-left">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[15px] font-extrabold text-slate-900">
                {t.findBuyers}
              </div>
              <div className="text-xs text-slate-500 font-medium">
                {t.findBuyersSub}
              </div>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400" />
        </button>
      </div>

      {/* Market Snapshot */}
      <div className="bg-slate-900 text-white rounded-2xl p-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <TrendingUp className="w-5 h-5 text-emerald-400" />
          <div>
            <div className="text-[11px] text-slate-400 font-semibold">
              {district.localMandiName}
            </div>
            <div className="text-sm font-extrabold">
              {crop.emoji} {crop.name[lang]}: ₹
              {Math.round(crop.basePriceKg * district.priceMultiplier)}/kg today
            </div>
          </div>
        </div>
        <button
          onClick={onOpenVoice}
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold px-3 py-1.5 rounded-full transition"
        >
          {t.voiceFab}
        </button>
      </div>
    </div>
  );
};
