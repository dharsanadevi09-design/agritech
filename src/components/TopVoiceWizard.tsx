import React, { useEffect, useState } from 'react';
import { Mic, MicOff, Volume2, X, CheckCircle2 } from 'lucide-react';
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

function getStepsForTab(tab: AppTab): FlowStep[] {
  switch (tab) {
    case 'home':
      return [
        { id: 'crop', q: { en: 'Which crop?', ta: 'எந்த பயிர்?' } },
        { id: 'qty', q: { en: 'How many kg?', ta: 'எத்தனை கிலோ?' } },
        { id: 'price', q: { en: 'Price ₹/kg?', ta: 'விலை ₹/கிலோ?' } },
        { id: 'status', q: { en: 'Harvested or Stored?', ta: 'அறுவடை / சேமிப்பு?' } },
      ];
    case 'market':
    case 'plan':
      return [
        { id: 'crop', q: { en: 'Which crop?', ta: 'எந்த பயிர்?' } },
        { id: 'crates', q: { en: 'How many crates?', ta: 'எத்தனை கிரேட்?' } },
        { id: 'cold', q: { en: 'Cold store? Yes/No', ta: 'குளிர் சேமிப்பு? ஆம்/இல்லை' } },
      ];
    case 'map':
    case 'profile':
      return [{ id: 'district', q: { en: 'Which district?', ta: 'எந்த மாவட்டம்?' } }];
    case 'match':
      return [
        { id: 'buyer_confirm', q: { en: 'Order top buyer? Yes/No', ta: 'சிறந்த வாங்குபவருக்கு ஆர்டரா?' } },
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
  onAddStock,
  onUpdateInput,
  onChangeDistrict,
  onConfirmTopBuyer,
  onToast,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [listening, setListening] = useState(false);
  const [heardText, setHeardText] = useState('');
  const [draftCrop, setDraftCrop] = useState<CropId>(input.cropId);
  const [draftQty, setDraftQty] = useState(100);
  const [draftPrice, setDraftPrice] = useState(
    Math.round(CROPS[input.cropId].basePriceKg * district.priceMultiplier)
  );
  const [done, setDone] = useState(false);

  const steps = getStepsForTab(tab);
  const current = steps[stepIdx];

  const askAndListen = (idx: number, cropMemo: CropId, qtyMemo: number, priceMemo: number) => {
    const st = steps[idx];
    if (!st) {
      setDone(true);
      return;
    }
    setStepIdx(idx);
    setHeardText('');
    speakText(st.q[lang], lang, () => {
      setListening(true);
      let finalTranscript = '';
      startVoiceCapture(
        lang,
        (t) => {
          finalTranscript = t;
          setHeardText(t);
        },
        () => {
          setListening(false);
          if (!finalTranscript.trim()) return;
          const numMatch = finalTranscript.replace(/,/g, '').match(/\d+/);
          const isYes = /\b(yes|yeah|ok|okay|sure|confirm|aam|aama|sari)\b|ஆம்|சரி|உறுதி/i.test(
            finalTranscript
          );

          let nextCrop = cropMemo;
          let nextQty = qtyMemo;
          let nextPrice = priceMemo;

          if (st.id === 'crop') {
            nextCrop = detectCrop(finalTranscript) ?? cropMemo;
            setDraftCrop(nextCrop);
            if (tab === 'market' || tab === 'plan') {
              onUpdateInput({ cropId: nextCrop });
            }
          } else if (st.id === 'qty') {
            nextQty = numMatch ? Math.max(1, Number(numMatch[0])) : qtyMemo;
            setDraftQty(nextQty);
          } else if (st.id === 'price') {
            nextPrice = numMatch ? Math.max(1, Number(numMatch[0])) : priceMemo;
            setDraftPrice(nextPrice);
          } else if (st.id === 'status') {
            const isStore = /store|cold|kulir|சேமி/i.test(finalTranscript);
            const c = CROPS[nextCrop];
            onAddStock({
              id: `stk-${Date.now()}`,
              cropId: nextCrop,
              qtyKg: nextQty,
              crates: Math.max(1, Math.round(nextQty / c.crateKg)),
              farmerPriceKg: nextPrice,
              status: isStore ? 'stored' : 'harvested',
              addedAt: todayIso(),
              storedAt: isStore ? todayIso() : undefined,
            });
            setDone(true);
            speakText(lang === 'ta' ? 'சேர்க்கப்பட்டது!' : 'Saved!', lang);
            return;
          } else if (st.id === 'crates') {
            if (numMatch) onUpdateInput({ crates: Math.max(1, Number(numMatch[0])) });
          } else if (st.id === 'cold') {
            onUpdateInput({ hasColdStoreAccess: isYes });
          } else if (st.id === 'district') {
            const found = detectDistrictFuzzy(finalTranscript);
            if (found) {
              onChangeDistrict(found);
              onToast(`📍 ${found}`);
            }
          } else if (st.id === 'buyer_confirm') {
            if (isYes) onConfirmTopBuyer();
          }

          if (idx + 1 < steps.length) {
            setTimeout(() => askAndListen(idx + 1, nextCrop, nextQty, nextPrice), 350);
          } else {
            setDone(true);
            speakText(lang === 'ta' ? 'முடிந்தது!' : 'Done!', lang);
            setTimeout(onClose, 900);
          }
        },
        () => setListening(false)
      );
    });
  };

  useEffect(() => {
    if (!open) {
      stopSpeaking();
      setListening(false);
      setDone(false);
      return;
    }
    setDone(false);
    setStepIdx(0);
    setDraftCrop(input.cropId);
    const defaultPrice = Math.round(CROPS[input.cropId].basePriceKg * district.priceMultiplier);
    setDraftPrice(defaultPrice);
    askAndListen(0, input.cropId, 100, defaultPrice);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open || !current) return null;

  return (
    <div className="shrink-0 z-30 px-3 pt-2">
      <div className="glass-card-strong border-2 border-emerald-400/70 rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2 shadow-xl">
        <button
          type="button"
          onClick={() => askAndListen(stepIdx, draftCrop, draftQty, draftPrice)}
          aria-label="Listen again"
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
          </div>
          <div className="text-xs font-black text-slate-900 truncate">
            {done ? (lang === 'ta' ? 'முடிந்தது!' : 'Done!') : current.q[lang]}
          </div>
          {heardText && (
            <div className="text-[10.5px] font-bold text-slate-600 truncate">“{heardText}”</div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            onClose();
          }}
          aria-label="Close voice wizard"
          className="w-8 h-8 rounded-full bg-white/80 text-slate-600 flex items-center justify-center shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
