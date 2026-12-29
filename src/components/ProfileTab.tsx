import React, { useState } from 'react';
import {
  UserCheck,
  Mic,
  MapPin,
  LogOut,
  History,
  Check,
  Cloud,
  CloudOff,
  RefreshCw,
} from 'lucide-react';
import { ProfitShieldScene } from './AgriIllustrations';
import { SalesCalendarPanel } from './SalesCalendarPanel';
import { FarmerProfile, Language, SaleHistoryItem, SalesLedgerEntry } from '../types';
import { CROPS, DISTRICTS } from '../data/agriData';
import { calculateTotalSavedRecursive } from '../engine/aiEngine';
import { UI_TEXT } from '../i18n';
import { detectDistrictFuzzy } from '../engine/voiceParser';
import { startVoiceCapture } from '../services/speech';
import { DbSyncState } from '../lib/supabaseClient';

interface ProfileTabProps {
  farmer: FarmerProfile;
  history: SaleHistoryItem[];
  ledger: SalesLedgerEntry[];
  lang: Language;
  dbState: DbSyncState;
  dbError?: string;
  onSyncNow: () => void;
  onChangeDistrict: (districtId: string) => void;
  onFeedbackSubmit: (id: string, actualPriceKg: number) => void;
  onResetFarmer: () => void;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  farmer,
  history,
  ledger,
  lang,
  dbState,
  dbError,
  onSyncNow,
  onChangeDistrict,
  onFeedbackSubmit,
  onResetFarmer,
}) => {
  const t = UI_TEXT[lang];
  const [draftPrices, setDraftPrices] = useState<Record<string, string>>({});
  const [distMicActive, setDistMicActive] = useState(false);
  const [distMsg, setDistMsg] = useState('');
  const totalSaved = calculateTotalSavedRecursive(history);

  const handleDistrictVoice = () => {
    if (distMicActive) return;
    setDistMsg('');
    setDistMicActive(true);
    startVoiceCapture(
      lang,
      (transcript) => {
        const found = detectDistrictFuzzy(transcript);
        if (found) {
          onChangeDistrict(found);
          setDistMsg(`✓ ${DISTRICTS.find((d) => d.id === found)?.name}`);
        } else {
          setDistMsg(`Heard: "${transcript}" — try Madurai, Salem, Erode...`);
        }
      },
      () => setDistMicActive(false),
      (msg) => setDistMsg(msg)
    );
  };

  return (
    <div className="flex flex-col gap-3.5 pb-4">
      {/* Farmer Account Card */}
      <div className="bg-gradient-to-br from-[#123526] to-[#2D6A4F] text-white rounded-3xl p-4.5 shadow-md">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-amber-400 text-slate-950 font-black text-2xl flex items-center justify-center shadow-sm">
            {farmer.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-extrabold truncate">{farmer.name}</h2>
            <p className="text-xs text-emerald-100 font-medium">
              +91 {farmer.phone} • {farmer.farmAcres} {lang === 'ta' ? 'ஏக்கர்' : 'acres'}
            </p>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-white/15 px-2 py-0.5 rounded-full">
                {farmer.voiceCreated ? (
                  <>
                    <Mic className="w-3 h-3 text-emerald-300" />{' '}
                    {lang === 'ta' ? 'குரல் கணக்கு' : 'Voice Onboarded'}
                  </>
                ) : (
                  <>
                    <UserCheck className="w-3 h-3 text-emerald-300" />{' '}
                    {lang === 'ta' ? 'சரிபார்க்கப்பட்ட விவசாயி' : 'Verified Farmer'}
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* District Switcher + Voice Mic */}
        <div className="mt-4 bg-white/12 rounded-2xl p-2.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold flex items-center gap-1 text-emerald-100">
              <MapPin className="w-3.5 h-3.5" />{' '}
              {lang === 'ta' ? 'மாவட்டம் (38)' : 'District (38 TN)'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleDistrictVoice}
                title="Speak district name"
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition ${
                  distMicActive ? 'bg-red-500 text-white animate-pulse' : 'bg-amber-400 text-slate-950'
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>
              <select
                value={farmer.districtId}
                onChange={(e) => onChangeDistrict(e.target.value)}
                className="bg-white text-slate-900 rounded-xl px-3 py-1.5 text-xs font-extrabold outline-none"
              >
                {DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {lang === 'ta' ? d.nameTa : d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {distMsg && (
            <div className="text-[11px] font-bold text-amber-200 px-1">{distMsg}</div>
          )}
        </div>
      </div>

      {/* Supabase Cloud Sync Status */}
      <div
        className={`rounded-2xl p-3 border flex items-start justify-between gap-2 ${
          dbState === 'synced'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
            : dbState === 'syncing'
            ? 'bg-sky-50 border-sky-200 text-sky-950'
            : 'bg-amber-50 border-amber-300 text-amber-950'
        }`}
      >
        <div className="flex items-start gap-2 min-w-0">
          {dbState === 'synced' ? (
            <Cloud className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <CloudOff className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          )}
          <div className="min-w-0">
            <div className="text-xs font-extrabold">
              {dbState === 'synced'
                ? lang === 'ta'
                  ? 'Supabase DB இணைந்தது'
                  : 'Supabase DB Synced'
                : dbState === 'syncing'
                ? lang === 'ta'
                  ? 'சேமிக்கிறது...'
                  : 'Syncing to Supabase...'
                : dbState === 'auth_disabled'
                ? lang === 'ta'
                  ? 'Anonymous Sign-In ஆஃப் செய்யப்பட்டுள்ளது'
                  : 'Enable Anonymous Sign-In in Supabase'
                : dbState === 'not_configured'
                ? lang === 'ta'
                  ? 'Supabase Env Key சேர்க்கவில்லை (Local Only)'
                  : 'Local Only — Add Supabase Env Keys'
                : lang === 'ta'
                ? 'Supabase இணைப்பு பிழை'
                : 'Supabase Sync Error'}
            </div>
            {dbError && (
              <div className="text-[10.5px] font-semibold opacity-85 break-words mt-0.5">
                {dbError}
              </div>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onSyncNow}
          disabled={dbState === 'syncing'}
          className="shrink-0 inline-flex items-center gap-1 bg-white/90 border border-slate-300 hover:bg-white text-slate-900 text-[10.5px] font-extrabold px-2.5 py-1.5 rounded-xl disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${dbState === 'syncing' ? 'animate-spin' : ''}`} />
          <span>{lang === 'ta' ? 'சிங்க்' : 'Sync'}</span>
        </button>
      </div>

      {/* Impact Summary */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ProfitShieldScene className="w-12 h-12 shrink-0" />
          <div>
            <div className="text-[11px] font-bold text-emerald-800">
              {t.seasonSaved}
            </div>
            <div className="text-xl font-black text-emerald-950">
              ₹{totalSaved.toLocaleString('en-IN')}
            </div>
          </div>
        </div>
        <div className="text-right text-[11px] font-bold text-emerald-800">
          {history.length} {lang === 'ta' ? 'சேமித்த திட்டங்கள்' : 'saved plans'}
        </div>
      </div>

      {/* Daily / Monthly / Yearly Sales Calendar */}
      <SalesCalendarPanel ledger={ledger} lang={lang} />

      {/* Saved Harvest Plans & Feedback Loop */}
      <div className="glass-card rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-emerald-700" />
          <h3 className="text-sm font-extrabold text-slate-900">
            {t.historyTitle}
          </h3>
        </div>
        <p className="text-[11px] text-slate-500 font-medium -mt-2">
          {t.feedbackHint}
        </p>

        {history.map((item) => {
          const crop = CROPS[item.cropId];
          return (
            <div
              key={item.id}
              className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col gap-2"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-xs font-extrabold text-slate-900">
                    {crop.emoji} {crop.name[lang]} • {item.crates} {crop.unitLabel[lang]} ({item.kg} kg)
                  </div>
                  <div className="text-[11px] text-slate-500 font-semibold">
                    {item.date} • {item.recommendedOption}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-black text-emerald-800">
                    ₹{item.expectedProfit.toLocaleString('en-IN')}
                  </div>
                  {item.savedAmount > 0 && (
                    <div className="text-[10px] font-extrabold text-emerald-600">
                      +₹{item.savedAmount.toLocaleString('en-IN')}{' '}
                      {lang === 'ta' ? 'சேமிப்பு' : 'saved'}
                    </div>
                  )}
                </div>
              </div>

              {item.actualPriceKg ? (
                <div className="text-[11px] font-bold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg px-2.5 py-1 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  {lang === 'ta'
                    ? `கருத்து பதிவு: விற்ற விலை ₹${item.actualPriceKg}/கிலோ (AI கற்றலுக்கு உதவும்!)`
                    : `Feedback logged: actually sold at ₹${item.actualPriceKg}/kg (helps AI learn!)`}
                </div>
              ) : (
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    placeholder={lang === 'ta' ? 'விற்ற விலை ₹/கிலோ?' : 'Actual ₹/kg sold?'}
                    value={draftPrices[item.id] ?? ''}
                    onChange={(e) =>
                      setDraftPrices((p) => ({ ...p, [item.id]: e.target.value }))
                    }
                    className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold outline-none focus:border-emerald-600"
                  />
                  <button
                    onClick={() => {
                      const val = Number(draftPrices[item.id]);
                      if (val > 0) {
                        onFeedbackSubmit(item.id, val);
                        setDraftPrices((p) => ({ ...p, [item.id]: '' }));
                      }
                    }}
                    className="bg-[#123526] text-white text-xs font-extrabold px-3 py-1.5 rounded-lg"
                  >
                    {lang === 'ta' ? 'பதிவு' : 'Log'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Reset / Re-run Onboarding for Judges */}
      <button
        onClick={onResetFarmer}
        className="w-full py-3.5 rounded-2xl border-2 border-red-200 bg-red-50 hover:bg-red-100 text-red-800 font-extrabold text-xs flex items-center justify-center gap-2 transition"
      >
        <LogOut className="w-4 h-4" />
        {t.signOut}
      </button>
    </div>
  );
};
