import React from 'react';
import {
  ThermometerSun,
  Droplets,
  MapPin,
  Volume2,
  ArrowRight,
  Sparkles,
  Mic,
} from 'lucide-react';
import {
  HarvestScene,
  MandiMarketScene,
  BuyerHandshakeScene,
  ProfitShieldScene,
} from './AgriIllustrations';
import {
  AppTab,
  CropId,
  DistrictInfo,
  FarmerProfile,
  ForecastOutput,
  Language,
  SaleHistoryItem,
  WeatherForecastBundle,
  WeatherLive,
} from '../types';
import { CROPS, CROP_LIST } from '../data/agriData';
import { calculateTotalSavedRecursive } from '../engine/aiEngine';
import type { LiveMandiPrice } from '../api/backendApi';
import { WeatherForecastCard } from './WeatherForecastCard';
import { UI_TEXT } from '../i18n';
import { speakText } from '../services/speech';

interface HomeTabProps {
  farmer: FarmerProfile;
  district: DistrictInfo;
  weather: WeatherLive;
  weather7d: WeatherForecastBundle | null;
  liveMandi: LiveMandiPrice;
  activeCropId: CropId;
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
  weather7d,
  liveMandi,
  activeCropId,
  forecast,
  history,
  lang,
  onNavigate,
  onOpenVoice,
}) => {
  const t = UI_TEXT[lang];
  const crop = CROPS[activeCropId];
  const isLiveForCrop =
    liveMandi.source === 'live_agmarknet' &&
    liveMandi.cropId === activeCropId &&
    liveMandi.district === district.name &&
    Boolean(liveMandi.modalPriceKg);
  const totalSaved = calculateTotalSavedRecursive(history);
  const displayRate =
    isLiveForCrop && liveMandi.modalPriceKg
      ? liveMandi.modalPriceKg
      : Math.round(crop.basePriceKg * district.priceMultiplier);
  const heatHigh = weather.tempC >= 32;

  const handleGreetSpeak = () => {
    const msg =
      lang === 'ta'
        ? `வணக்கம் ${farmer.name}. ${district.nameTa} வெப்பம் ${weather.tempC} டிகிரி. ${forecast.headlineAdvice.ta}`
        : `Welcome ${farmer.name}. ${district.name}, ${weather.tempC} degrees. ${forecast.headlineAdvice.en}`;
    speakText(msg, lang);
  };

  return (
    <div className="flex flex-col gap-3 pb-4">
      {/* Clean Hero Greeting + Today's Snapshot */}
      <div className="bg-gradient-to-br from-[#123526] via-[#1B533A] to-[#2D6A4F] rounded-3xl p-4 text-white shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] text-emerald-200 font-semibold flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {lang === 'ta' ? district.nameTa : district.name}
            </p>
            <h2 className="text-xl font-extrabold mt-0.5 tracking-tight">
              {t.vanakkam}, {farmer.name}!
            </h2>
          </div>
          <button
            onClick={handleGreetSpeak}
            className="flex items-center gap-1 bg-white/18 hover:bg-white/28 border border-white/25 rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95"
          >
            <Volume2 className="w-4 h-4 text-amber-300" />
            {t.listenAdvice}
          </button>
        </div>

        {/* Simple 3-Stat Strip: Rate • Weather • Saved */}
        <div className="grid grid-cols-3 gap-2 mt-3.5 text-center">
          <div className="bg-white/12 border border-white/15 rounded-2xl py-2 px-1">
            <div className="text-[10px] text-emerald-100 font-semibold truncate">
              {crop.emoji} {crop.name[lang]}
            </div>
            <div className="text-sm font-black text-white mt-0.5">₹{displayRate}/kg</div>
            <div className="text-[9px] font-bold text-amber-200">
              {isLiveForCrop
                ? lang === 'ta'
                  ? 'நேரடி'
                  : 'LIVE'
                : lang === 'ta'
                ? 'மதிப்பீடு'
                : 'EST.'}
            </div>
          </div>

          <div className="bg-white/12 border border-white/15 rounded-2xl py-2 px-1">
            <div className="text-[10px] text-emerald-100 font-semibold flex items-center justify-center gap-0.5">
              <ThermometerSun className="w-3 h-3 text-amber-300" />
              {weather.tempC}°C
            </div>
            <div className="text-sm font-black text-white mt-0.5 flex items-center justify-center gap-0.5">
              <Droplets className="w-3 h-3 text-sky-300" />
              {weather.humidityPct}%
            </div>
            <div className={`text-[9px] font-bold ${heatHigh ? 'text-red-200' : 'text-emerald-200'}`}>
              {heatHigh
                ? lang === 'ta'
                  ? 'வெயில் அதிகம்'
                  : 'High Heat'
                : lang === 'ta'
                ? 'சாதாரணம்'
                : 'Normal'}
            </div>
          </div>

          <div className="bg-white/12 border border-white/15 rounded-2xl py-2 px-1">
            <div className="text-[10px] text-emerald-100 font-semibold truncate">
              {lang === 'ta' ? 'சேமிப்பு' : 'Saved'}
            </div>
            <div className="text-sm font-black text-amber-300 mt-0.5">
              ₹{totalSaved.toLocaleString('en-IN')}
            </div>
            <div className="text-[9px] font-bold text-emerald-200">
              {history.length} {lang === 'ta' ? 'திட்டம்' : 'saved'}
            </div>
          </div>
        </div>
      </div>

      {/* One Clear Primary Call-to-Action */}
      <button
        onClick={() => onNavigate('plan')}
        className="w-full text-left bg-emerald-50 border-2 border-emerald-500/70 hover:border-emerald-600 rounded-2xl p-3.5 shadow-sm transition active:scale-[0.99] flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <ProfitShieldScene className="w-11 h-11 shrink-0" />
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-emerald-700">
              <Sparkles className="w-3 h-3" />
              {lang === 'ta' ? 'இன்றைய சிறந்த முடிவு' : 'Best Action Today'}
            </span>
            <p className="text-[13.5px] font-extrabold text-emerald-950 leading-snug mt-0.5 line-clamp-2">
              {forecast.headlineAdvice[lang]}
            </p>
          </div>
        </div>
        <ArrowRight className="w-5 h-5 text-emerald-700 shrink-0" />
      </button>

      {/* Clean 2x2 Big Action Grid — Zero Clutter */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          onClick={() => onNavigate('market')}
          className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-500 p-3 flex flex-col items-center text-center gap-1.5 shadow-sm active:scale-[0.98] transition"
        >
          <HarvestScene className="w-12 h-12" />
          <div className="text-[13px] font-extrabold text-slate-900 leading-tight">
            {lang === 'ta' ? `சந்தை (${CROP_LIST.length})` : `Market (${CROP_LIST.length})`}
          </div>
          <div className="text-[10.5px] text-slate-500 font-semibold">
            {lang === 'ta' ? 'காய்கறி, பழம், பூ' : 'Veg, Fruits, Flowers'}
          </div>
        </button>

        <button
          onClick={() => onNavigate('map')}
          className="bg-white rounded-2xl border border-slate-200 hover:border-amber-500 p-3 flex flex-col items-center text-center gap-1.5 shadow-sm active:scale-[0.98] transition"
        >
          <MandiMarketScene className="w-12 h-12" />
          <div className="text-[13px] font-extrabold text-slate-900 leading-tight">
            {t.openMap}
          </div>
          <div className="text-[10.5px] text-slate-500 font-semibold">
            {t.openMapSub}
          </div>
        </button>

        <button
          onClick={() => onNavigate('match')}
          className="bg-white rounded-2xl border border-slate-200 hover:border-teal-500 p-3 flex flex-col items-center text-center gap-1.5 shadow-sm active:scale-[0.98] transition"
        >
          <BuyerHandshakeScene className="w-12 h-12" />
          <div className="text-[13px] font-extrabold text-slate-900 leading-tight">
            {t.findBuyers}
          </div>
          <div className="text-[10.5px] text-slate-500 font-semibold">
            {t.findBuyersSub}
          </div>
        </button>

        <button
          onClick={onOpenVoice}
          className="bg-gradient-to-br from-[#123526] to-[#1E6B47] rounded-2xl p-3 flex flex-col items-center text-center justify-center gap-1.5 shadow-sm text-white active:scale-[0.98] transition"
        >
          <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center">
            <Mic className="w-6 h-6 text-amber-300" />
          </div>
          <div className="text-[13px] font-extrabold leading-tight">
            {t.voiceFab}
          </div>
          <div className="text-[10.5px] text-emerald-100 font-semibold">
            {lang === 'ta' ? 'தமிழ் / English' : 'Tamil / English'}
          </div>
        </button>
      </div>

      {/* Compact 7-Day Weather Alert */}
      {weather7d && (
        <WeatherForecastCard
          bundle={weather7d}
          districtName={lang === 'ta' ? district.nameTa : district.name}
          lang={lang}
          showChart={false}
        />
      )}
    </div>
  );
};
