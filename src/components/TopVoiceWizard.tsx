import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, X, CheckCircle2, Sparkles, Send } from 'lucide-react';
import { AppTab, CropId, DistrictInfo, HarvestInput, HarvestStockItem, Language } from '../types';
import { CROPS } from '../data/agriData';
import { detectCrop, detectDistrictFuzzy } from '../engine/voiceParser';
import { todayIso } from '../engine/orderCalc';
import { speakText, startVoiceCapture, stopSpeaking } from '../services/speech';

interface TopVoiceWizardProps {
  open: boolean;
  tab: AppTab;
  lang: Language;
  district: DistrictInfo;
  input: HarvestInput;
  onClose: () => void;
  onOpenFullVoice?: () => void;
  onAddStock: (item: HarvestStockItem) => void;
  onUpdateInput: (patch: Partial<HarvestInput>) => void;
  onChangeDistrict: (districtId: string) => void;
  onConfirmTopBuyer: () => void;
  onToast: (msg: string) => void;
}

type FlowStep =
  | { id: 'crop'; q: { en: string; ta: string } }
  | { id: 'qty'; q: { en: string; ta: string } }
  | { id: 'price'; q: { en: string; ta: string } }
  | { id: 'status'; q: { en: string; ta: string } }
  | { id: 'crates'; q: { en: string; ta: string } }
  | { id: 'cold'; q: { en: string; ta: string } }
  | { id: 'district'; q: { en: string; ta: string } }
  | { id: 'buyer_confirm'; q: { en: string; ta: string } };

export function getStepsForTab(tab: AppTab): FlowStep[] {
  switch (tab) {
    case 'home':
      return [
        { id: 'crop', q: { en: 'Which crop do you have?', ta: 'உங்களிடம் எந்த பயிர் உள்ளது?' } },
        { id: 'qty', q: { en: 'How many kilograms?', ta: 'எத்தனை கிலோ?' } },
        { id: 'price', q: { en: 'Your price per kg?', ta: 'ஒரு கிலோ விலை என்ன?' } },
        { id: 'status', q: { en: 'Store or Sell?', ta: 'சேமிப்பு அல்லது விற்கவா?' } },
      ];
    case 'market':
    case 'plan':
      return [
        { id: 'crop', q: { en: 'Which crop are you checking?', ta: 'எந்த பயிரை பார்க்கிறீர்கள்?' } },
        { id: 'crates', q: { en: 'How many crates?', ta: 'எத்தனை கிரேட்?' } },
        { id: 'cold', q: { en: 'Do you have cold storage? Yes or No.', ta: 'குளிர் சேமிப்பு உள்ளதா? ஆம் அல்லது இல்லை.' } },
      ];
    case 'map':
    case 'profile':
      return [{ id: 'district', q: { en: 'Which district?', ta: 'எந்த மாவட்டம்?' } }];
    case 'match':
      return [
        { id: 'buyer_confirm', q: { en: 'Place order with top buyer? Yes or No.', ta: 'சிறந்த வாங்குபவருக்கு ஆர்டர் செய்யலாமா? ஆம் அல்லது இல்லை.' } },
      ];
  }
}

export const TopVoiceWizard: React.FC<TopVoiceWizardProps> = ({
  open,
  tab,
  lang,
  district,
  input,
  onClose,
  onOpenFullVoice,
  onAddStock,
  onUpdateInput,
  onChangeDistrict,
  onConfirmTopBuyer,
  onToast,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [heardText, setHeardText] = useState('');
  const [draftAnswer, setDraftAnswer] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [draftCrop, setDraftCrop] = useState<CropId>(input.cropId);
  const [draftQty, setDraftQty] = useState(100);
  const [draftPrice, setDraftPrice] = useState(
    Math.round(CROPS[input.cropId].basePriceKg * district.priceMultiplier)
  );
  const [done, setDone] = useState(false);

  const stopRef = useRef<(() => void) | null>(null);
  const sessionRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const steps = getStepsForTab(tab);
  const current = steps[stepIdx];

  const stopAll = () => {
    sessionRef.current += 1;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    stopRef.current?.();
    stopRef.current = null;
    stopSpeaking();
    setSpeaking(false);
    setListening(false);
  };

  const applyAnswer = (
    raw: string,
    idx: number,
    cropMemo: CropId,
    qtyMemo: number,
    priceMemo: number,
    skipTts = false
  ) => {
    const clean = raw.trim();
    const st = steps[idx];
    if (!clean || !st) return;

    const numMatch = clean.replace(/,/g, '').match(/\d+/);
    const isYes = /\b(yes|yeah|ok|okay|sure|confirm|aam|aama|sari)\b|ஆம்|சரி|உறுதி/i.test(clean);

    let nextCrop = cropMemo;
    let nextQty = qtyMemo;
    let nextPrice = priceMemo;

    if (st.id === 'crop') {
      const matched = detectCrop(clean);
      if (matched) {
        nextCrop = matched;
        setDraftCrop(nextCrop);
        if (tab === 'market' || tab === 'plan') {
          onUpdateInput({ cropId: nextCrop });
        }
        onToast(`✓ ${lang === 'ta' ? CROPS[nextCrop].name.ta : CROPS[nextCrop].name.en}`);
      } else {
        setErrorMsg(
          lang === 'ta'
            ? `"${clean}" பயிர் புரியவில்லை — தக்காளி, வெங்காயம் போல சொல்லுங்கள்.`
            : `Did not match crop "${clean}" — try Tomato, Onion, Mango.`
        );
        return;
      }
    } else if (st.id === 'qty') {
      nextQty = numMatch ? Math.max(1, Number(numMatch[0])) : qtyMemo;
      setDraftQty(nextQty);
    } else if (st.id === 'price') {
      nextPrice = numMatch ? Math.max(1, Number(numMatch[0])) : priceMemo;
      setDraftPrice(nextPrice);
    } else if (st.id === 'status') {
      const isSell = /sell|sale|list|virk|vikk|விற்/i.test(clean);
      const c = CROPS[nextCrop];
      onAddStock({
        id: `stk-${Date.now()}`,
        cropId: nextCrop,
        qtyKg: nextQty,
        crates: Math.max(1, Math.round(nextQty / c.crateKg)),
        farmerPriceKg: nextPrice,
        status: isSell ? 'listed' : 'stored',
        addedAt: todayIso(),
        storedAt: isSell ? undefined : todayIso(),
      });
      setDone(true);
      speakText(
        isSell
          ? lang === 'ta'
            ? 'விற்பனைக்கு சேர்க்கப்பட்டது!'
            : 'Listed for sale!'
          : lang === 'ta'
          ? 'சேமிப்பில் சேர்க்கப்பட்டது!'
          : 'Saved to storage!',
        lang
      );
      timerRef.current = setTimeout(onClose, 1000);
      return;
    } else if (st.id === 'crates') {
      const nextCrates = numMatch ? Math.max(1, Number(numMatch[0])) : input.crates;
      onUpdateInput({ crates: nextCrates });
      onToast(`✓ ${nextCrates} crates`);
    } else if (st.id === 'cold') {
      onUpdateInput({ hasColdStoreAccess: isYes });
      onToast(isYes ? '❄️ Cold store ON' : '🌡️ No cold store');
    } else if (st.id === 'district') {
      const found = detectDistrictFuzzy(clean);
      if (found) {
        onChangeDistrict(found);
        onToast(`📍 ${found}`);
      } else {
        setErrorMsg(
          lang === 'ta' ? 'மாவட்டம் புரியவில்லை — மீண்டும் சொல்லவும்.' : 'District not recognized — try again.'
        );
        return;
      }
    } else if (st.id === 'buyer_confirm') {
      if (isYes) onConfirmTopBuyer();
    }

    let prefixAck = '';
    if (st.id === 'crop') {
      prefixAck = lang === 'ta' ? `${CROPS[nextCrop].name.ta}.` : `${CROPS[nextCrop].name.en}.`;
    } else if (st.id === 'qty') {
      prefixAck = lang === 'ta' ? `${nextQty} கிலோ.` : `${nextQty} kg.`;
    } else if (st.id === 'price') {
      prefixAck = lang === 'ta' ? `${nextPrice} ரூபாய்.` : `${nextPrice} rupees.`;
    } else if (st.id === 'crates') {
      prefixAck = lang === 'ta' ? 'சரி.' : 'Okay.';
    }

    setErrorMsg('');
    setDraftAnswer('');
    if (idx + 1 < steps.length) {
      timerRef.current = setTimeout(
        () => askAndListen(idx + 1, nextCrop, nextQty, nextPrice, skipTts, prefixAck),
        220
      );
    } else {
      setDone(true);
      speakText(lang === 'ta' ? 'முடிந்தது!' : 'All done!', lang);
      timerRef.current = setTimeout(onClose, 1100);
    }
  };

  const listenNow = (idx: number, cropMemo: CropId, qtyMemo: number, priceMemo: number) => {
    const mySession = sessionRef.current;
    stopRef.current?.();
    setSpeaking(false);
    setErrorMsg('');
    setHeardText('');
    setListening(true);

    let finalTranscript = '';
    stopRef.current = startVoiceCapture(
      lang,
      (t) => {
        if (mySession !== sessionRef.current) return;
        finalTranscript = t;
        setHeardText(t);
      },
      () => {
        if (mySession !== sessionRef.current) return;
        stopRef.current = null;
        setListening(false);
        if (finalTranscript.trim()) {
          applyAnswer(finalTranscript, idx, cropMemo, qtyMemo, priceMemo, false);
        }
      },
      (msg) => {
        if (mySession !== sessionRef.current) return;
        setErrorMsg(msg);
      }
    );
  };

  const askAndListen = (
    idx: number,
    cropMemo: CropId,
    qtyMemo: number,
    priceMemo: number,
    directListen = false,
    prefixText = ''
  ) => {
    const st = steps[idx];
    if (!st) {
      setDone(true);
      return;
    }
    stopAll();
    const mySession = sessionRef.current;
    setStepIdx(idx);
    setHeardText('');
    setErrorMsg('');

    if (directListen) {
      listenNow(idx, cropMemo, qtyMemo, priceMemo);
      return;
    }

    const spokenLine = prefixText ? `${prefixText} ${st.q[lang]}` : st.q[lang];
    setSpeaking(true);
    speakText(spokenLine, lang, () => {
      if (mySession !== sessionRef.current) return;
      setSpeaking(false);
      // Small 200ms breath so mic never records the tail of the AI's own voice
      timerRef.current = setTimeout(() => {
        if (mySession !== sessionRef.current) return;
        listenNow(idx, cropMemo, qtyMemo, priceMemo);
      }, 200);
    });
  };

  useEffect(() => {
    if (!open) {
      stopAll();
      setDone(false);
      setErrorMsg('');
      setDraftAnswer('');
      return;
    }
    setDone(false);
    setStepIdx(0);
    setDraftCrop(input.cropId);
    const defaultPrice = Math.round(CROPS[input.cropId].basePriceKg * district.priceMultiplier);
    setDraftPrice(defaultPrice);
    // Start directly inside the open transition; speakText has a guaranteed timeout fallback
    askAndListen(0, input.cropId, 100, defaultPrice, false);
    return () => {
      stopAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tab]);

  if (!open || !current) return null;

  const handleMicTap = () => {
    if (listening) {
      stopRef.current?.();
      stopRef.current = null;
      setListening(false);
    } else if (speaking) {
      // Skip TTS and start listening immediately inside click gesture
      askAndListen(stepIdx, draftCrop, draftQty, draftPrice, true);
    } else {
      // Speak the current question aloud, then automatically listen!
      askAndListen(stepIdx, draftCrop, draftQty, draftPrice, false);
    }
  };

  const handleTextSubmit = () => {
    if (!draftAnswer.trim()) return;
    stopAll();
    applyAnswer(draftAnswer, stepIdx, draftCrop, draftQty, draftPrice, true);
  };

  return (
    <div className="shrink-0 z-30 px-3 pt-2">
      <div className="glass-card-strong border-2 border-emerald-400/70 rounded-2xl px-3 py-2.5 flex flex-col gap-2 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleMicTap}
            aria-label={listening ? 'Stop listening' : 'Tap to speak'}
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-white shadow ${
              listening ? 'bg-red-600 animate-pulse' : 'bg-emerald-600'
            }`}
          >
            {done ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : listening ? (
              <MicOff className="w-5 h-5" />
            ) : (
              <Mic className="w-5 h-5" />
            )}
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-black text-emerald-700">
              <Volume2 className="w-3.5 h-3.5 shrink-0" />
              <span>
                {stepIdx + 1}/{steps.length}
              </span>
              {speaking && (
                <span className="text-sky-700 animate-pulse">
                  • {lang === 'ta' ? 'கேட்கிறது...' : 'Asking...'}
                </span>
              )}
              {listening && (
                <span className="text-red-600 animate-pulse">
                  • {lang === 'ta' ? 'பேசவும்...' : 'Listening...'}
                </span>
              )}
            </div>
            <div className="text-xs font-black text-slate-900 truncate">
              {done ? (lang === 'ta' ? 'முடிந்தது!' : 'Done!') : current.q[lang]}
            </div>
            {heardText && (
              <div className="text-[10.5px] font-bold text-emerald-800 truncate">“{heardText}”</div>
            )}
          </div>

          {onOpenFullVoice && (
            <button
              type="button"
              onClick={() => {
                stopAll();
                onOpenFullVoice();
              }}
              aria-label="Ask AI anything"
              title="Ask AI"
              className="inline-flex items-center gap-1 bg-emerald-50 border border-emerald-200 text-emerald-900 text-[10px] font-extrabold px-2 py-1.5 rounded-full shrink-0"
            >
              <Sparkles className="w-3 h-3" />
              <span>AI</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              stopAll();
              onClose();
            }}
            aria-label="Close voice wizard"
            className="w-8 h-8 rounded-full bg-white/80 text-slate-600 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="text-[10.5px] font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5">
            {errorMsg}
          </div>
        )}

        {!done && (
          <div className="flex items-center gap-1.5">
            <input
              value={draftAnswer}
              onChange={(e) => setDraftAnswer(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleTextSubmit()}
              placeholder={
                lang === 'ta' ? 'இங்கே டைப் செய்தும் பதில் சொல்லலாம்' : 'Or type answer here...'
              }
              className="flex-1 bg-white/90 border border-slate-200 focus:border-emerald-600 outline-none rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-900"
            />
            <button
              type="button"
              onClick={handleTextSubmit}
              disabled={!draftAnswer.trim()}
              aria-label="Submit answer"
              className="w-8 h-8 rounded-xl bg-[#123526] disabled:opacity-40 text-white flex items-center justify-center shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
