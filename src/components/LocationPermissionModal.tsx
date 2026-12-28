import React from 'react';
import { MapPin, ShieldCheck } from 'lucide-react';
import { Language } from '../types';

interface LocationPermissionModalProps {
  open: boolean;
  lang: Language;
  locating: boolean;
  errorMsg?: string;
  onAllow: (mode: 'while_using' | 'only_this_time') => void;
  onDeny: () => void;
}

/**
 * Native Android/iOS-style Location Permission dialog
 * ("While using the app" / "Only this time" / "Don't allow").
 */
export const LocationPermissionModal: React.FC<LocationPermissionModalProps> = ({
  open,
  lang,
  locating,
  errorMsg,
  onAllow,
  onDeny,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-[360px] bg-white rounded-[28px] p-5 shadow-2xl flex flex-col items-center text-center gap-3 screen-enter">
        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center shadow-inner">
          <MapPin className="w-7 h-7" />
        </div>

        <div>
          <h3 className="text-[16.5px] font-extrabold text-slate-900 leading-snug">
            {lang === 'ta' ? (
              <>
                <span className="text-emerald-800">AgriSense AI</span> உங்கள் இருப்பிடத்தை பயன்படுத்த அனுமதிக்கவா?
              </>
            ) : (
              <>
                Allow <span className="text-emerald-800">AgriSense AI</span> to access this device’s location?
              </>
            )}
          </h3>
          <p className="text-[11.5px] text-slate-500 font-medium mt-1.5 leading-relaxed">
            {lang === 'ta'
              ? 'உங்கள் பண்ணை, அருகிலுள்ள மண்டிகள், குளிர் சேமிப்பு மற்றும் நம்பகமான வாங்குபவர்களை வரைபடத்தில் காட்ட இருப்பிடம் தேவை.'
              : 'Required to show your farm pin, nearby verified buyers, mandis, and cold-storage routes on the map.'}
          </p>
        </div>

        {/* Mini visual accuracy badges like Android 14+ */}
        <div className="flex items-center justify-center gap-4 w-full py-1">
          <div className="flex flex-col items-center gap-1">
            <div className="w-14 h-14 rounded-full border-2 border-emerald-500 bg-emerald-50 flex items-center justify-center relative">
              <span className="w-3 h-3 rounded-full bg-emerald-600" />
              <span className="w-7 h-7 rounded-full border border-emerald-400/60 absolute" />
            </div>
            <span className="text-[10.5px] font-bold text-slate-700">
              {lang === 'ta' ? 'துல்லியமானது' : 'Precise'}
            </span>
          </div>
          <div className="flex flex-col items-center gap-1 opacity-75">
            <div className="w-14 h-14 rounded-full border-2 border-slate-300 bg-slate-50 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-slate-500" />
            </div>
            <span className="text-[10.5px] font-bold text-slate-600">
              {lang === 'ta' ? 'பாதுகாப்பானது' : 'Private & Safe'}
            </span>
          </div>
        </div>

        {errorMsg && (
          <p className="w-full text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
            {errorMsg}
          </p>
        )}

        {/* Classic 3 Native Permission Buttons */}
        <div className="w-full flex flex-col gap-2 mt-1">
          <button
            type="button"
            disabled={locating}
            onClick={() => onAllow('while_using')}
            className="w-full py-3 rounded-2xl bg-[#123526] hover:bg-[#1B533A] text-white text-xs font-extrabold tracking-wide transition active:scale-[0.98] disabled:opacity-60"
          >
            {locating
              ? lang === 'ta'
                ? 'இருப்பிடம் கண்டறியப்படுகிறது...'
                : 'Detecting location...'
              : lang === 'ta'
              ? 'ஆப்பை பயன்படுத்தும் போது மட்டும்'
              : 'While using the app'}
          </button>
          <button
            type="button"
            disabled={locating}
            onClick={() => onAllow('only_this_time')}
            className="w-full py-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-950 border border-emerald-200 text-xs font-extrabold transition active:scale-[0.98] disabled:opacity-60"
          >
            {lang === 'ta' ? 'இந்த ஒரு முறை மட்டும்' : 'Only this time'}
          </button>
          <button
            type="button"
            onClick={onDeny}
            className="w-full py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
          >
            {lang === 'ta' ? 'அனுமதிக்க வேண்டாம்' : 'Don’t allow'}
          </button>
        </div>
      </div>
    </div>
  );
};
