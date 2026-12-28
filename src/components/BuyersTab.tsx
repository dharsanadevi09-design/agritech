import React from 'react';
import { Phone, MessageCircle, BadgeCheck, Star, Truck, Award } from 'lucide-react';
import { CropId, ForecastOutput, Language } from '../types';
import { CROPS } from '../data/agriData';
import { BuyerHandshakeScene, MandiMarketScene } from './AgriIllustrations';

interface BuyersTabProps {
  forecast: ForecastOutput;
  cropId: CropId;
  crates: number;
  lang: Language;
}

export const BuyersTab: React.FC<BuyersTabProps> = ({
  forecast,
  cropId,
  crates,
  lang,
}) => {
  const crop = CROPS[cropId];

  const shareOffer = (buyerName: string, net: number, priceKg?: number) => {
    const text = `Vanakkam ${buyerName}! I have ${crates} ${crop.unitLabel.en} (${forecast.totalKg} kg) of fresh ${crop.name.en} ready. AgriSense matched rate: ₹${priceKg ?? '-'}/kg (est. ₹${net.toLocaleString('en-IN')}). Are you available for pickup?`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  return (
    <div className="flex flex-col gap-3 pb-4">
      <div className="bg-gradient-to-r from-[#123526] to-[#0F766E] text-white rounded-3xl p-4 shadow-md">
        <div className="flex items-center gap-2 text-emerald-200 text-[11px] font-bold uppercase tracking-wider">
          <Award className="w-4 h-4" />
          AI Buyer–Seller Matching
        </div>
        <h2 className="text-lg font-extrabold mt-1">
          {lang === 'ta'
            ? `${crates} ${crop.unitLabel.ta} ${crop.name.ta} — சிறந்த வாங்குபவர்கள்`
            : `Top Matches for ${crates} ${crop.unitLabel.en} ${crop.name.en}`}
        </h2>
        <p className="text-xs text-emerald-100 mt-0.5">
          {lang === 'ta'
            ? 'போக்குவரத்து செலவு & அழுகல் போக அதிக நிகர தொகை அடிப்படையில்.'
            : 'Ranked by net payout after transport cost, delay & spoilage loss.'}
        </p>
      </div>

      {forecast.buyerMatches.map((match, idx) => (
        <div
          key={match.node.id}
          className={`bg-white rounded-2xl p-4 shadow-sm border-2 transition ${
            idx === 0 ? 'border-emerald-500 ring-2 ring-emerald-100' : 'border-slate-200'
          }`}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="shrink-0">
                {match.node.type === 'mandi' ? (
                  <MandiMarketScene className="w-12 h-12" />
                ) : (
                  <BuyerHandshakeScene className="w-12 h-12" />
                )}
              </div>
              <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                {idx === 0 && (
                  <span className="text-[10px] font-extrabold bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                    #1 BEST MATCH
                  </span>
                )}
                <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                  {match.tag[lang]}
                </span>
                {match.node.pickupReady && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                    <Truck className="w-3 h-3" /> Pickup Ready
                  </span>
                )}
              </div>
              <h3 className="text-[15px] font-extrabold text-slate-900 mt-1.5 flex items-center gap-1">
                {match.node.name}
                {match.node.verified && (
                  <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
              </h3>
              <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 mt-0.5">
                <span className="inline-flex items-center gap-0.5 text-amber-600 font-bold">
                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                  {match.node.rating}
                </span>
                <span>• {match.node.distanceKm} km</span>
                <span>• ₹{match.node.pricePerKg}/kg</span>
              </div>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-[10px] font-bold uppercase text-slate-400">Match</div>
              <div className="text-xl font-black text-emerald-700">{match.score}%</div>
            </div>
          </div>

          <div className="mt-3 bg-[#F4F9F5] rounded-xl p-2.5 flex items-center justify-between border border-emerald-100">
            <div>
              <div className="text-[10px] font-bold uppercase text-slate-500">
                Est. Net Payout
              </div>
              <div className="text-lg font-black text-slate-900">
                ₹{match.netPayout.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="text-right text-[11px] font-semibold text-slate-600">
              <div>Loss: <strong className="text-red-600">{match.transitLossPct}%</strong></div>
              <div>Transport: ₹{match.transportCost.toLocaleString('en-IN')}</div>
            </div>
          </div>

          <p className="text-xs text-slate-600 mt-2 font-medium">
            {match.reason[lang]}
          </p>

          <div className="grid grid-cols-2 gap-2 mt-3">
            <a
              href={`tel:${match.node.phone.replace(/\s/g, '')}`}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition"
            >
              <Phone className="w-3.5 h-3.5" />
              {lang === 'ta' ? 'அழைக்கவும்' : 'Call Buyer'}
            </a>
            <button
              onClick={() => shareOffer(match.node.name, match.netPayout, match.node.pricePerKg)}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#25D366] hover:brightness-105 text-slate-950 text-xs font-extrabold transition"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Offer
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
