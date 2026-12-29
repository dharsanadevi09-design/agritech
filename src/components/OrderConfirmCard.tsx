import React, { useState } from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  Truck,
  TrendingUp,
  Receipt,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { BuyerOrder, Language } from '../types';
import { CROPS } from '../data/agriData';

interface OrderConfirmCardProps {
  order: BuyerOrder;
  lang: Language;
  onConfirm: (orderId: string, gstPct: number) => void;
  onReject?: (orderId: string) => void;
}

export const OrderConfirmCard: React.FC<OrderConfirmCardProps> = ({
  order,
  lang,
  onConfirm,
  onReject,
}) => {
  const crop = CROPS[order.cropId];
  const [gstPct, setGstPct] = useState<number>(order.gstPct);

  const gstAmount = Math.round((order.grossAmount * gstPct) / 100);
  const netProfit = Math.max(
    0,
    order.grossAmount - gstAmount - order.transportCost - order.spoilageLossAmount
  );
  const isConfirmed = order.status === 'confirmed';

  return (
    <div
      className={`rounded-3xl p-3.5 flex flex-col gap-2.5 ${
        isConfirmed ? 'glass-emerald' : 'glass-amber'
      }`}
    >
      {/* Top Status Row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-2xl shrink-0">{crop.emoji}</span>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-900 truncate flex items-center gap-1">
              <span>{order.buyerName}</span>
              {order.buyerVerified && (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              )}
            </div>
            <div className="text-[11px] font-bold text-slate-600">
              {lang === 'ta' ? crop.name.ta : crop.name.en} • {order.qtyKg} kg
            </div>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-1 rounded-full uppercase shrink-0 ${
            isConfirmed
              ? 'bg-emerald-600 text-white'
              : 'bg-amber-500 text-white'
          }`}
        >
          {isConfirmed ? (
            <>
              <CheckCircle2 className="w-3 h-3" />
              {lang === 'ta' ? 'Order Placed' : 'Order Placed'}
            </>
          ) : (
            <>
              <Sparkles className="w-3 h-3" />
              {lang === 'ta' ? 'Ordered' : 'Ordered'}
            </>
          )}
        </span>
      </div>

      {/* Extra Amount Highlight */}
      <div
        className={`rounded-2xl px-3 py-2 flex items-center justify-between text-xs font-black ${
          order.extraGainVsMarket >= 0
            ? 'bg-emerald-600/15 text-emerald-900 border border-emerald-500/30'
            : 'bg-red-500/10 text-red-800 border border-red-400/30'
        }`}
      >
        <span className="inline-flex items-center gap-1">
          <TrendingUp className="w-4 h-4" />
          {lang === 'ta' ? 'சந்தையை விட கூடுதல்' : 'Extra vs Market'}
        </span>
        <span className="text-sm">
          {order.extraGainVsMarket >= 0 ? '+' : ''}₹
          {order.extraGainVsMarket.toLocaleString('en-IN')}
        </span>
      </div>

      {/* Icon-First Transparent Amount Breakdown */}
      <div className="bg-white/70 rounded-2xl p-2.5 border border-white/80 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] font-bold">
        <div className="flex justify-between">
          <span className="text-slate-500">{lang === 'ta' ? 'வாங்குபவர்' : 'Buyer Rate'}</span>
          <span className="text-slate-900">₹{order.buyerRateKg}/kg</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">{lang === 'ta' ? 'சந்தை' : 'Market'}</span>
          <span className="text-slate-700">₹{order.marketRateKg}/kg</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500 inline-flex items-center gap-0.5">
            <Receipt className="w-3 h-3" /> GST ({gstPct}%)
          </span>
          <span className="text-slate-800">-₹{gstAmount.toLocaleString('en-IN')}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500 inline-flex items-center gap-0.5">
            <Truck className="w-3 h-3" /> {lang === 'ta' ? 'போக்குவரத்து' : 'Transport'}
          </span>
          <span className="text-slate-800">-₹{order.transportCost.toLocaleString('en-IN')}</span>
        </div>
        <div className="flex justify-between col-span-2 border-t border-slate-200/80 pt-1.5">
          <span className="text-slate-600">{lang === 'ta' ? 'மொத்த தொகை' : 'Gross'}</span>
          <span className="text-slate-900">₹{order.grossAmount.toLocaleString('en-IN')}</span>
        </div>
        <div className="flex justify-between col-span-2">
          <span className="text-emerald-900 font-black text-xs">
            {lang === 'ta' ? '💰 நிகர லாபம்' : '💰 Net Profit'}
          </span>
          <span className="text-emerald-800 font-black text-base">
            ₹{netProfit.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {/* GST 0% / 5% quick toggle + Actions */}
      {!isConfirmed && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setGstPct((g) => (g === 0 ? 5 : 0))}
            className="px-2.5 py-2 rounded-xl bg-white/80 border border-slate-200 text-[10.5px] font-extrabold text-slate-700 shrink-0"
          >
            GST {gstPct}%
          </button>
          {onReject && (
            <button
              type="button"
              onClick={() => onReject(order.id)}
              className="p-2 rounded-xl bg-white/80 border border-red-200 text-red-600 shrink-0"
              aria-label="Decline order"
            >
              <XCircle className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onConfirm(order.id, gstPct)}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#123526] to-[#059669] text-white text-xs font-black shadow flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            {lang === 'ta' ? 'விற்பனையை உறுதிசெய்' : 'Confirm Sale'}
          </button>
        </div>
      )}
    </div>
  );
};
