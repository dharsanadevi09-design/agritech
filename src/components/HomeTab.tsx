import React from 'react';
import {
  ThermometerSun,
  Droplets,
  MapPin,
  Volume2,
  CalendarDays,
  TrendingUp,
  Store,
  Map as MapIcon,
  Bell,
} from 'lucide-react';
import {
  AppTab,
  BuyerOrder,
  CropId,
  DistrictInfo,
  FarmerProfile,
  ForecastOutput,
  HarvestStockItem,
  Language,
  SalesLedgerEntry,
  WeatherLive,
} from '../types';
import { CROPS, CROP_LIST } from '../data/agriData';
import type { LiveMandiPrice } from '../api/backendApi';
import { HarvestStockPanel } from './HarvestStockPanel';
import { OrderConfirmCard } from './OrderConfirmCard';
import { UI_TEXT } from '../i18n';
import { speakText } from '../services/speech';

interface HomeTabProps {
  farmer: FarmerProfile;
  district: DistrictInfo;
  weather: WeatherLive;
  liveMandi: LiveMandiPrice;
  activeCropId: CropId;
  forecast: ForecastOutput;
  stock: HarvestStockItem[];
  orders: BuyerOrder[];
  ledger: SalesLedgerEntry[];
  lang: Language;
  onNavigate: (tab: AppTab) => void;
  onOpenCalendar: () => void;
  onAddStock: (item: HarvestStockItem) => void;
  onMoveToStore: (id: string) => void;
  onListForSale: (item: HarvestStockItem) => void;
  onDeleteStock: (id: string) => void;
  onConfirmOrder: (orderId: string, gstPct: number) => void;
  onRejectOrder: (orderId: string) => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  farmer,
  district,
  weather,
  liveMandi,
  activeCropId,
  forecast,
  stock,
  orders,
  ledger,
  lang,
  onNavigate,
  onOpenCalendar,
  onAddStock,
  onMoveToStore,
  onListForSale,
  onDeleteStock,
  onConfirmOrder,
  onRejectOrder,
}) => {
  const t = UI_TEXT[lang];
  const crop = CROPS[activeCropId];
  const isLiveForCrop =
    liveMandi.source === 'live_agmarknet' &&
    liveMandi.cropId === activeCropId &&
    liveMandi.district === district.name &&
    Boolean(liveMandi.modalPriceKg);
  const displayRate =
    isLiveForCrop && liveMandi.modalPriceKg
      ? liveMandi.modalPriceKg
      : Math.round(crop.basePriceKg * district.priceMultiplier);
  const heatHigh = weather.tempC >= 32;

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayEarned = ledger
    .filter((e) => e.date === todayIso)
    .reduce((s, e) => s + e.netProfit, 0);
  const totalEarned = ledger.reduce((s, e) => s + e.netProfit, 0);

  const pendingOrders = orders.filter((o) => o.status === 'ordered');
  const recentConfirmed = orders.filter((o) => o.status === 'confirmed').slice(0, 2);

  const handleGreetSpeak = () => {
    const msg =
      lang === 'ta'
        ? `வணக்கம் ${farmer.name}. ${pendingOrders.length} ஆர்டர் உள்ளது. ${forecast.headlineAdvice.ta}`
        : `Hi ${farmer.name}. ${pendingOrders.length} order waiting. ${forecast.headlineAdvice.en}`;
    speakText(msg, lang);
  };

  return (
    <div className="flex flex-col gap-3 pb-4">
      {/* Frosted Glass Dark Hero */}
      <div className="glass-dark rounded-3xl p-4 text-white">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] text-emerald-200 font-semibold flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {lang === 'ta' ? district.nameTa : district.name}
            </p>
            <h2 className="text-xl font-black mt-0.5 tracking-tight">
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

        {/* Clean 3-Stat Strip: Rate • Weather • Today/Total Sales */}
        <div className="grid grid-cols-3 gap-2 mt-3 text-center">
          <div className="bg-white/12 border border-white/15 rounded-2xl py-2 px-1">
            <div className="text-[10px] text-emerald-100 font-semibold truncate">
              {crop.emoji} {crop.name[lang]}
            </div>
            <div className="text-sm font-black text-white mt-0.5">₹{displayRate}/kg</div>
            <div className="text-[9px] font-bold text-amber-200">
              {isLiveForCrop ? 'LIVE' : 'EST.'}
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
              {heatHigh ? (lang === 'ta' ? 'வெயில்' : 'Hot') : lang === 'ta' ? 'நலம்' : 'OK'}
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenCalendar}
            className="bg-white/12 hover:bg-white/20 border border-white/15 rounded-2xl py-2 px-1 transition"
          >
            <div className="text-[10px] text-emerald-100 font-semibold flex items-center justify-center gap-0.5">
              <CalendarDays className="w-3 h-3 text-amber-300" />
              {lang === 'ta' ? 'காலண்டர்' : 'Sales'}
            </div>
            <div className="text-sm font-black text-amber-300 mt-0.5">
              ₹{(todayEarned || totalEarned).toLocaleString('en-IN')}
            </div>
            <div className="text-[9px] font-bold text-emerald-200">
              {todayEarned > 0
                ? lang === 'ta'
                  ? 'இன்று'
                  : 'Today'
                : lang === 'ta'
                ? 'மொத்தம்'
                : 'Total'}
            </div>
          </button>
        </div>
      </div>

      {/* ===== INCOMING BUYER ORDERS (Ordered -> Confirm -> Order Placed) ===== */}
      {(pendingOrders.length > 0 || recentConfirmed.length > 0) && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-black text-slate-900">
                {pendingOrders.length > 0
                  ? lang === 'ta'
                    ? `புதிய ஆர்டர் (${pendingOrders.length})`
                    : `Orders to Confirm (${pendingOrders.length})`
                  : lang === 'ta'
                  ? 'உறுதிப்படுத்திய ஆர்டர்கள்'
                  : 'Confirmed Orders'}
              </span>
            </div>
          </div>

          {pendingOrders.map((ord) => (
            <OrderConfirmCard
              key={ord.id}
              order={ord}
              lang={lang}
              onConfirm={onConfirmOrder}
              onReject={onRejectOrder}
            />
          ))}

          {pendingOrders.length === 0 &&
            recentConfirmed.map((ord) => (
              <OrderConfirmCard
                key={ord.id}
                order={ord}
                lang={lang}
                onConfirm={onConfirmOrder}
              />
            ))}
        </div>
      )}

      {/* ===== MY HARVEST STOCK (Add Crop + Qty + Price + AI Voice Wizard + Sell/Store Opinion) ===== */}
      <HarvestStockPanel
        items={stock}
        district={district}
        tempC={weather.tempC}
        humidityPct={weather.humidityPct}
        lang={lang}
        onAddStock={onAddStock}
        onMoveToStore={onMoveToStore}
        onListForSale={onListForSale}
        onDeleteStock={onDeleteStock}
      />

      {/* ===== CLEAN 4-ICON SHORTCUT STRIP (Glass) ===== */}
      <div className="grid grid-cols-4 gap-2">
        <button
          onClick={() => onNavigate('market')}
          className="glass-card rounded-2xl py-2.5 px-1 flex flex-col items-center gap-1 active:scale-95 transition"
        >
          <Store className="w-5 h-5 text-emerald-700" />
          <span className="text-[10px] font-extrabold text-slate-900">
            {lang === 'ta' ? `சந்தை` : `Market`}
          </span>
          <span className="text-[9px] font-bold text-slate-500">{CROP_LIST.length}</span>
        </button>

        <button
          onClick={() => onNavigate('plan')}
          className="glass-card rounded-2xl py-2.5 px-1 flex flex-col items-center gap-1 active:scale-95 transition"
        >
          <TrendingUp className="w-5 h-5 text-teal-700" />
          <span className="text-[10px] font-extrabold text-slate-900">
            {lang === 'ta' ? 'அபாயம்' : 'Risk'}
          </span>
          <span className="text-[9px] font-bold text-slate-500">P10–P90</span>
        </button>

        <button
          onClick={() => onNavigate('map')}
          className="glass-card rounded-2xl py-2.5 px-1 flex flex-col items-center gap-1 active:scale-95 transition"
        >
          <MapIcon className="w-5 h-5 text-amber-700" />
          <span className="text-[10px] font-extrabold text-slate-900">
            {lang === 'ta' ? 'மண்டி' : 'Mandis'}
          </span>
          <span className="text-[9px] font-bold text-slate-500">21 TN</span>
        </button>

        <button
          onClick={onOpenCalendar}
          className="glass-card rounded-2xl py-2.5 px-1 flex flex-col items-center gap-1 active:scale-95 transition"
        >
          <CalendarDays className="w-5 h-5 text-indigo-700" />
          <span className="text-[10px] font-extrabold text-slate-900">
            {lang === 'ta' ? 'காலண்டர்' : 'Calendar'}
          </span>
          <span className="text-[9px] font-bold text-slate-500">D/M/Y</span>
        </button>
      </div>
    </div>
  );
};
