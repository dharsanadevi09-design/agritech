import React, { useState } from 'react';
import {
  Phone,
  Star,
  Truck,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Flag,
  SearchCheck,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { BuyerTrustReport, CropId, ForecastOutput, Language } from '../types';
import { CROPS } from '../data/agriData';
import { checkUnknownBuyer } from '../engine/aiSecurity';
import { BuyerHandshakeScene, MandiMarketScene } from './AgriIllustrations';

interface BuyersTabProps {
  forecast: ForecastOutput;
  cropId: CropId;
  crates: number;
  lang: Language;
  baselinePriceKg: number;
  onPlaceBuyerOrder: (params: {
    buyerName: string;
    buyerPhone: string;
    buyerVerified: boolean;
    buyerRateKg: number;
    distanceKm: number;
  }) => void;
}

export const BuyersTab: React.FC<BuyersTabProps> = ({
  forecast,
  cropId,
  crates,
  lang,
  baselinePriceKg,
  onPlaceBuyerOrder,
}) => {
  const crop = CROPS[cropId];
  const [reportedIds, setReportedIds] = useState<string[]>([]);
  const [showChecker, setShowChecker] = useState(false);
  const [checkPhone, setCheckPhone] = useState('');
  const [checkPrice, setCheckPrice] = useState('');
  const [asksAdvance, setAsksAdvance] = useState(false);
  const [checkResult, setCheckResult] = useState<BuyerTrustReport | null>(null);

  const handleRunScamCheck = () => {
    const offered = Number(checkPrice) || baselinePriceKg;
    const report = checkUnknownBuyer(checkPhone, offered, baselinePriceKg, asksAdvance);
    setCheckResult(report);
  };

  const verifiedCount = forecast.buyerMatches.filter((m) => m.trust.verdict === 'real').length;
  const flaggedCount = forecast.buyerMatches.filter((m) => m.trust.verdict === 'suspicious').length;

  return (
    <div className="flex flex-col gap-3 pb-4">
      {/* Demo Sample Data Banner (Honest Labeling) */}
      <div className="bg-amber-50/90 border border-amber-300 rounded-2xl px-3 py-2 flex items-center gap-2 text-xs font-extrabold text-amber-950">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
        <span>
          {lang === 'ta'
            ? 'Demo மாதிரி வாங்குபவர்கள் — உண்மையான சரிபார்க்கப்பட்ட பட்டியல் அல்ல.'
            : 'Demo sample buyers — not real verified businesses.'}
        </span>
      </div>

      {/* AI Security Header */}
      <div className="bg-gradient-to-r from-[#123526] to-[#0F766E] text-white rounded-3xl p-4 shadow-md flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-emerald-200 text-[10.5px] font-extrabold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            {lang === 'ta' ? 'AI வாங்குபவர் பாதுகாப்பு (Demo)' : 'Buyer Check (Demo)'}
          </div>
          <span className="text-[10px] font-bold bg-white/15 px-2.5 py-0.5 rounded-full">
            {lang === 'ta'
              ? `${verifiedCount} மாதிரி • ${flaggedCount} எச்சரிக்கை`
              : `${verifiedCount} Demo • ${flaggedCount} Flagged`}
          </span>
        </div>
        <h2 className="text-base font-extrabold leading-tight">
          {lang === 'ta'
            ? `${crates} ${crop.unitLabel.ta} ${crop.name.ta} — சரிபார்க்கப்பட்ட வாங்குபவர்கள்`
            : `Verified Matches for ${crates} ${crop.unitLabel.en} ${crop.name.en}`}
        </h2>
        <button
          onClick={() => setShowChecker((v) => !v)}
          className="mt-1 inline-flex items-center justify-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold py-2 rounded-xl transition"
        >
          <SearchCheck className="w-4 h-4" />
          {showChecker
            ? lang === 'ta'
              ? 'சோதனை பெட்டியை மூடு'
              : 'Close AI Scam Checker'
            : lang === 'ta'
            ? 'புதிய வாங்குபவர் உண்மையா? சோதனையிடு'
            : 'Check Unknown Buyer (Real vs Fake)'}
        </button>
      </div>

      {/* Interactive AI Fake/Real Buyer Scam Checker */}
      {showChecker && (
        <div className="bg-white rounded-2xl border-2 border-amber-400 p-4 shadow-sm flex flex-col gap-2.5 screen-enter">
          <div className="text-xs font-extrabold text-slate-900">
            {lang === 'ta'
              ? 'AI போலி வாங்குபவர் சோதனை'
              : 'AI Fake-Buyer Verification Scanner'}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              value={checkPhone}
              onChange={(e) => setCheckPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder={lang === 'ta' ? 'போன் எண் (10 இலக்கம்)' : 'Buyer phone (10 digits)'}
              className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-emerald-600"
            />
            <input
              type="number"
              value={checkPrice}
              onChange={(e) => setCheckPrice(e.target.value)}
              placeholder={
                lang === 'ta'
                  ? `கூறும் விலை ₹/கிலோ (சரா. ₹${baselinePriceKg})`
                  : `Offered ₹/kg (avg ₹${baselinePriceKg})`
              }
              className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-emerald-600"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={asksAdvance}
              onChange={(e) => setAsksAdvance(e.target.checked)}
              className="w-4 h-4 accent-red-600"
            />
            {lang === 'ta'
              ? 'வாங்குபவர் முன்பணம் / கமிஷன் கேட்கிறாரா?'
              : 'Did buyer ask for advance fee / commission?'}
          </label>
          <button
            onClick={handleRunScamCheck}
            className="w-full py-2.5 rounded-xl bg-[#123526] text-white text-xs font-extrabold"
          >
            {lang === 'ta' ? 'AI பாதுகாப்பு சோதனை செய்' : 'Run AI Security Scan'}
          </button>

          {checkResult && (
            <div
              className={`rounded-xl p-3 border-2 flex flex-col gap-1.5 ${
                checkResult.verdict === 'suspicious'
                  ? 'bg-red-50 border-red-400'
                  : checkResult.verdict === 'caution'
                  ? 'bg-amber-50 border-amber-400'
                  : 'bg-emerald-50 border-emerald-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black">
                  {checkResult.badgeLabel[lang]}
                </span>
                <span className="text-sm font-black">
                  {lang === 'ta' ? 'நம்பிக்கை:' : 'Trust:'} {checkResult.trustScore}/100
                </span>
              </div>
              {checkResult.warningText && (
                <p className="text-[11px] font-bold text-red-800 leading-snug">
                  {checkResult.warningText[lang]}
                </p>
              )}
              <div className="flex flex-col gap-1 mt-1">
                {checkResult.checks.map((c, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-[10.5px] font-semibold">
                    {c.passed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                    )}
                    <span className="text-slate-800">
                      <strong>{c.label[lang]}:</strong> {c.detail[lang]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Ranked Buyers with AI Trust Score & Fraud Alerts */}
      {forecast.buyerMatches.map((match, idx) => {
        const isScam = match.trust.verdict === 'suspicious';
        const isReported = reportedIds.includes(match.node.id);
        return (
          <div
            key={match.node.id}
            className={`bg-white rounded-2xl p-4 shadow-sm border-2 transition ${
              isScam
                ? 'border-red-400 bg-red-50/40'
                : idx === 0
                ? 'border-emerald-500 ring-2 ring-emerald-100'
                : 'border-slate-200'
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
                    {!isScam && idx === 0 && (
                      <span className="text-[9.5px] font-extrabold bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                        {lang === 'ta' ? '#1 Demo தேர்வு' : '#1 DEMO PICK'}
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-0.5 text-[9.5px] font-extrabold px-2 py-0.5 rounded-full ${
                        isScam
                          ? 'bg-red-600 text-white'
                          : match.trust.verdict === 'caution'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                      }`}
                    >
                      {isScam ? (
                        <ShieldAlert className="w-3 h-3" />
                      ) : (
                        <ShieldCheck className="w-3 h-3" />
                      )}
                      {match.trust.badgeLabel[lang]} ({match.trust.trustScore}%)
                    </span>
                    {match.node.pickupReady && !isScam && (
                      <span className="inline-flex items-center gap-0.5 text-[9.5px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                        <Truck className="w-3 h-3" />{' '}
                        {lang === 'ta' ? 'உடனடி பிக்கப்' : 'Pickup Ready'}
                      </span>
                    )}
                  </div>
                  <h3 className="text-[14.5px] font-extrabold text-slate-900 mt-1.5 flex items-center gap-1 leading-tight">
                    <span className="truncate">{match.node.name}</span>
                    <span className="text-[9px] font-black bg-amber-100 text-amber-900 border border-amber-300 px-1.5 py-0.5 rounded-full shrink-0">
                      DEMO
                    </span>
                  </h3>
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 mt-0.5">
                    <span
                      className={`inline-flex items-center gap-0.5 font-bold ${
                        match.node.rating >= 4 ? 'text-amber-600' : 'text-red-600'
                      }`}
                    >
                      <Star className="w-3 h-3 fill-current" />
                      {match.node.rating}
                    </span>
                    <span>• {match.node.distanceKm} km</span>
                    <span>• ₹{match.node.pricePerKg}/kg</span>
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-[9.5px] font-bold uppercase text-slate-400">
                  {lang === 'ta' ? 'நம்பிக்கை' : 'Trust'}
                </div>
                <div
                  className={`text-lg font-black ${
                    isScam ? 'text-red-600' : 'text-emerald-700'
                  }`}
                >
                  {match.trust.trustScore}%
                </div>
              </div>
            </div>

            {/* Fraud Warning Box for Suspicious Buyers */}
            {match.trust.warningText && (
              <div className="mt-2.5 bg-red-100 border border-red-300 rounded-xl p-2.5 flex items-start gap-2 text-[11px] font-bold text-red-900">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{match.trust.warningText[lang]}</span>
              </div>
            )}

            {/* Security Verification Chips */}
            <div className="flex flex-wrap gap-1 mt-2.5">
              {match.trust.checks.map((ck, i) => (
                <span
                  key={i}
                  className={`inline-flex items-center gap-1 text-[9.5px] font-bold px-2 py-0.5 rounded-full border ${
                    ck.passed
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {ck.passed ? '✓' : '✕'} {ck.label[lang]}
                </span>
              ))}
            </div>

            {/* Vertical Stacked Amount Breakdown (line by line) */}
            <div className="mt-2.5 bg-white/75 rounded-2xl p-3 border border-white/85 flex flex-col gap-1.5 text-xs font-bold">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">{lang === 'ta' ? 'விலை' : 'Rate'}</span>
                <span className="text-slate-900">₹{match.node.pricePerKg ?? baselinePriceKg}/kg</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">{lang === 'ta' ? 'மொத்தம்' : 'Gross'}</span>
                <span className="text-slate-900">
                  ₹{((match.node.pricePerKg ?? baselinePriceKg) * forecast.totalKg).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 inline-flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5" />
                </span>
                <span className="text-slate-700">-₹{match.transportCost.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">{lang === 'ta' ? 'இழப்பு' : 'Loss'}</span>
                <span className="text-red-600">-{match.transitLossPct}%</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 pt-1.5">
                <span className="text-emerald-900 font-black">
                  {isScam ? '⚠' : '💰'} {lang === 'ta' ? 'நிகர தொகை' : 'Net Payout'}
                </span>
                <span className={`text-lg font-black ${isScam ? 'text-red-700' : 'text-emerald-800'}`}>
                  ₹{match.netPayout.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {isScam ? (
              <button
                disabled={isReported}
                onClick={() => setReportedIds((ids) => [...ids, match.node.id])}
                aria-label="Report suspicious buyer"
                className="w-full mt-3 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-slate-400 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
              >
                <Flag className="w-4 h-4" />
                <span>
                  {isReported ? '✓' : lang === 'ta' ? 'புகார்' : 'Report'}
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-2 mt-3">
                <button
                  onClick={() =>
                    onPlaceBuyerOrder({
                      buyerName: match.node.name,
                      buyerPhone: match.node.phone,
                      buyerVerified: match.node.verified,
                      buyerRateKg: match.node.pricePerKg ?? baselinePriceKg,
                      distanceKm: match.node.distanceKm,
                    })
                  }
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-gradient-to-r from-[#123526] to-[#059669] text-white text-xs font-black shadow transition active:scale-[0.98]"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{lang === 'ta' ? 'ஆர்டர்' : 'Order'}</span>
                </button>
                <a
                  href={`tel:${match.node.phone.replace(/\s/g, '')}`}
                  aria-label={`Call ${match.node.name}`}
                  title={match.node.phone}
                  className="w-12 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center shrink-0 transition"
                >
                  <Phone className="w-4 h-4" />
                </a>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
