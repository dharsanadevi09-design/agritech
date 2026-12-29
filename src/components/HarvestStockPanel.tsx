import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Plus,
  Snowflake,
  Flame,
  Tag,
  CheckCircle2,
  Volume2,
  Trash2,
} from 'lucide-react';
import { CropId, DistrictInfo, HarvestStockItem, Language } from '../types';
import { CROP_LIST, CROPS } from '../data/agriData';
import { detectCrop } from '../engine/voiceParser';
import { getStorageOpinion, todayIso } from '../engine/orderCalc';
import { speakText, startVoiceCapture, stopSpeaking, unlockSpeech } from '../services/speech';

interface HarvestStockPanelProps {
  items: HarvestStockItem[];
  district: DistrictInfo;
  tempC: number;
  humidityPct: number;
  lang: Language;
  onAddStock: (item: HarvestStockItem) => void;
  onMoveToStore: (id: string) => void;
  onListForSale: (item: HarvestStockItem) => void;
  onDeleteStock: (id: string) => void;
}

type WizardStep = 'crop' | 'qty' | 'price' | 'status';

const WIZARD_Q: Record<WizardStep, { en: string; ta: string }> = {
  crop: { en: 'Which crop?', ta: 'எந்த பயிர்?' },
  qty: { en: 'How many kg?', ta: 'எத்தனை கிலோ?' },
  price: { en: 'Your price ₹/kg?', ta: 'உங்கள் விலை ₹/கிலோ?' },
  status: { en: 'Store or Sell?', ta: 'சேமிப்பு அல்லது விற்கவா?' },
};

export const HarvestStockPanel: React.FC<HarvestStockPanelProps> = ({
  items,
  district,
  tempC,
  humidityPct,
  lang,
  onAddStock,
  onMoveToStore,
  onListForSale,
  onDeleteStock,
}) => {
  const [showForm, setShowForm] = useState(items.length === 0);
  const [cropId, setCropId] = useState<CropId>('tomato');
  const [qtyKg, setQtyKg] = useState('100');
  const [priceKg, setPriceKg] = useState('');
  const [status, setStatus] = useState<'stored' | 'listed'>('stored');

  const [wizardStep, setWizardStep] = useState<WizardStep | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const stopRef = useRef<(() => void) | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionRef = useRef(0);

  useEffect(() => {
    return () => {
      sessionRef.current += 1;
      if (timerRef.current) clearTimeout(timerRef.current);
      stopRef.current?.();
      stopRef.current = null;
      stopSpeaking();
    };
  }, []);

  const selectedCrop = CROPS[cropId];
  const marketRef = Math.max(5, Math.round(selectedCrop.basePriceKg * district.priceMultiplier));

  const finishAdd = (
    cId: CropId,
    qVal: number,
    pVal: number,
    st: 'stored' | 'listed'
  ) => {
    const c = CROPS[cId];
    const safeQty = Math.max(1, Math.round(qVal));
    const safePrice = Math.max(1, Math.round(pVal));
    onAddStock({
      id: `stk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      cropId: cId,
      qtyKg: safeQty,
      crates: Math.max(1, Math.round(safeQty / c.crateKg)),
      farmerPriceKg: safePrice,
      status: st,
      addedAt: todayIso(),
      storedAt: st === 'stored' ? todayIso() : undefined,
    });
    setShowForm(false);
    setWizardStep(null);
    setPriceKg('');
  };

  const runWizardStep = (
    step: WizardStep,
    draft: { c: CropId; q: number; p: number },
    skipTts = false,
    prefixText = ''
  ) => {
    sessionRef.current += 1;
    const mySession = sessionRef.current;
    if (timerRef.current) clearTimeout(timerRef.current);
    stopRef.current?.();
    stopRef.current = null;
    stopSpeaking();
    setShowForm(true);
    setWizardStep(step);
    setVoiceError('');

    const beginMic = () => {
      if (mySession !== sessionRef.current) return;
      setSpeaking(false);
      setListening(true);
      let heard = '';
      stopRef.current = startVoiceCapture(
        lang,
        (t) => {
          if (mySession !== sessionRef.current) return;
          heard = t;
        },
        () => {
          if (mySession !== sessionRef.current) return;
          setListening(false);
          stopRef.current = null;
          if (!heard.trim()) return;
          const numMatch = heard.replace(/,/g, '').match(/\d+/);
          if (step === 'crop') {
            const matched = detectCrop(heard) ?? draft.c;
            setCropId(matched);
            const ack = lang === 'ta' ? `${CROPS[matched].name.ta}.` : `${CROPS[matched].name.en}.`;
            timerRef.current = setTimeout(() => {
              if (mySession === sessionRef.current) runWizardStep('qty', { ...draft, c: matched }, false, ack);
            }, 220);
          } else if (step === 'qty') {
            const q = numMatch ? Number(numMatch[0]) : draft.q;
            setQtyKg(String(q));
            const ack = lang === 'ta' ? `${q} கிலோ.` : `${q} kg.`;
            timerRef.current = setTimeout(() => {
              if (mySession === sessionRef.current) runWizardStep('price', { ...draft, q }, false, ack);
            }, 220);
          } else if (step === 'price') {
            const p = numMatch ? Number(numMatch[0]) : draft.p;
            setPriceKg(String(p));
            const ack = lang === 'ta' ? `${p} ரூபாய்.` : `${p} rupees.`;
            timerRef.current = setTimeout(() => {
              if (mySession === sessionRef.current) runWizardStep('status', { ...draft, p }, false, ack);
            }, 220);
          } else if (step === 'status') {
            const isSell = /sell|sale|list|virk|vikk|விற்/i.test(heard);
            const finalSt: 'stored' | 'listed' = isSell ? 'listed' : 'stored';
            setStatus(finalSt);
            finishAdd(draft.c, draft.q, draft.p || marketRef, finalSt);
            speakText(
              finalSt === 'listed'
                ? lang === 'ta'
                  ? 'விற்பனைக்கு சேர்க்கப்பட்டது!'
                  : 'Listed for sale!'
                : lang === 'ta'
                ? 'சேமிப்பில் சேர்க்கப்பட்டது!'
                : 'Saved to storage!',
              lang
            );
          }
        },
        (msg) => {
          if (mySession !== sessionRef.current) return;
          setVoiceError(msg);
        }
      );
    };

    if (skipTts) {
      beginMic();
    } else {
      setSpeaking(true);
      const spokenLine = prefixText ? `${prefixText} ${WIZARD_Q[step][lang]}` : WIZARD_Q[step][lang];
      speakText(spokenLine, lang, () => {
        if (mySession !== sessionRef.current) return;
        setSpeaking(false);
        timerRef.current = setTimeout(beginMic, 200);
      });
    }
  };

  const toggleVoiceWizard = () => {
    unlockSpeech();
    if (listening || speaking || wizardStep) {
      if (speaking && wizardStep) {
        runWizardStep(
          wizardStep,
          { c: cropId, q: Number(qtyKg) || 100, p: Number(priceKg) || marketRef },
          true
        );
        return;
      }
      sessionRef.current += 1;
      if (timerRef.current) clearTimeout(timerRef.current);
      stopRef.current?.();
      stopRef.current = null;
      stopSpeaking();
      setSpeaking(false);
      setListening(false);
      setWizardStep(null);
      setVoiceError('');
      return;
    }
    // Always SPEAK the first question ("Which crop?") aloud first!
    runWizardStep(
      'crop',
      {
        c: cropId,
        q: Number(qtyKg) || 100,
        p: Number(priceKg) || marketRef,
      },
      false
    );
  };

  const activeItems = items.filter((i) => i.status !== 'sold');

  return (
    <div className="glass-card rounded-3xl p-3.5 flex flex-col gap-3">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-lg">🌾</span>
          <h3 className="text-sm font-black text-slate-900">
            {lang === 'ta' ? 'என் பயிர் இருப்பு' : 'My Harvest Stock'}
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleVoiceWizard}
            aria-label="AI Voice Add"
            title="AI Voice Add"
            className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm transition ${
              listening || wizardStep
                ? 'bg-red-600 text-white'
                : 'bg-emerald-600 text-white hover:bg-emerald-700'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="w-8 h-8 rounded-full bg-white/80 border border-slate-200 text-slate-800 flex items-center justify-center"
            aria-label="Add produce"
            title="Add produce"
          >
            <Plus className={`w-4 h-4 transition ${showForm ? 'rotate-45' : ''}`} />
          </button>
        </div>
      </div>

      {/* Live Voice Wizard Prompt Pill */}
      {wizardStep && (
        <div className="flex items-center justify-center gap-1.5 bg-emerald-600 text-white rounded-full py-1.5 px-3 text-xs font-extrabold shadow">
          <Volume2 className={`w-3.5 h-3.5 ${speaking ? 'animate-pulse' : ''}`} />
          <span>
            {WIZARD_Q[wizardStep][lang]}
            {speaking
              ? lang === 'ta'
                ? ' • கேட்கிறது'
                : ' • Asking...'
              : listening
              ? lang === 'ta'
                ? ' • பேசவும்'
                : ' • Listening...'
              : ''}
          </span>
        </div>
      )}
      {voiceError && (
        <div className="text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5 text-center">
          {voiceError}
        </div>
      )}

      {/* Compact Add Form */}
      {showForm && (
        <div className="bg-white/75 rounded-2xl p-3 border border-white/80 flex flex-col gap-2.5">
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-0.5 col-span-2">
              <span className="text-[10px] font-bold text-slate-500">
                {lang === 'ta' ? 'பயிர் (காய்கறி / பழம் / பூ)' : 'Veg / Fruit / Flower'}
              </span>
              <select
                value={cropId}
                onChange={(e) => setCropId(e.target.value as CropId)}
                className="bg-white/90 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-900 outline-none"
              >
                {CROP_LIST.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.emoji} {lang === 'ta' ? c.name.ta : c.name.en}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold text-slate-500">
                {lang === 'ta' ? 'அளவு (கிலோ)' : 'Qty (kg)'}
              </span>
              <input
                type="number"
                min={1}
                value={qtyKg}
                onChange={(e) => setQtyKg(e.target.value)}
                className="bg-white/90 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-900 outline-none"
              />
            </label>

            <label className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold text-slate-500">
                {lang === 'ta' ? `விலை (சந்தை ₹${marketRef})` : `Price ₹/kg (Mkt ₹${marketRef})`}
              </span>
              <input
                type="number"
                min={1}
                placeholder={String(marketRef)}
                value={priceKg}
                onChange={(e) => setPriceKg(e.target.value)}
                className="bg-white/90 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-900 outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setStatus('stored')}
              className={`py-2 rounded-xl text-[11px] font-extrabold border transition ${
                status === 'stored'
                  ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                  : 'bg-white/80 text-slate-700 border-slate-200'
              }`}
            >
              ❄️ {lang === 'ta' ? 'சேமிப்பு' : 'Store'}
            </button>
            <button
              type="button"
              onClick={() => setStatus('listed')}
              className={`py-2 rounded-xl text-[11px] font-extrabold border transition ${
                status === 'listed'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-white/80 text-slate-700 border-slate-200'
              }`}
            >
              🏷️ {lang === 'ta' ? 'விற்க' : 'Sell'}
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              finishAdd(
                cropId,
                Number(qtyKg) || 100,
                Number(priceKg) || marketRef,
                status
              )
            }
            className="w-full py-2.5 rounded-xl bg-[#123526] text-white text-xs font-black shadow"
          >
            {status === 'listed'
              ? lang === 'ta'
                ? '🏷️ விற்பனைக்கு சேர்க்கவும்'
                : '🏷️ List for Sale'
              : lang === 'ta'
              ? '❄️ சேமிப்பில் சேர்க்கவும்'
              : '❄️ Add to Storage'}
          </button>
        </div>
      )}

      {/* Stock Cards with Sell Now vs Store Opinion */}
      {activeItems.length === 0 ? (
        <div className="text-center py-3 text-xs font-semibold text-slate-600">
          {lang === 'ta' ? '+ அழுத்தி பயிர் சேர்க்கவும்' : 'Tap AI Add or + to add produce'}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {activeItems.map((item) => {
            const crop = CROPS[item.cropId];
            const op = getStorageOpinion(crop, tempC, humidityPct);
            const mkt = Math.max(5, Math.round(crop.basePriceKg * district.priceMultiplier));

            return (
              <div
                key={item.id}
                className="bg-white/75 rounded-2xl p-2.5 border border-white/85 flex flex-col gap-2 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-2xl shrink-0">{crop.emoji}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-slate-900 truncate">
                        {lang === 'ta' ? crop.name.ta : crop.name.en} • {item.qtyKg} kg
                      </div>
                      <div className="text-[10.5px] font-bold text-slate-600">
                        ₹{item.farmerPriceKg}/kg{' '}
                        <span className="text-slate-400">
                          ({lang === 'ta' ? 'சந்தை' : 'Mkt'} ₹{mkt})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Crisp PS-04 Opinion Badge */}
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-1 rounded-full shrink-0 ${
                      op.action === 'sell_now'
                        ? 'bg-red-100 text-red-800 border border-red-200'
                        : 'bg-sky-100 text-sky-800 border border-sky-200'
                    }`}
                  >
                    {op.action === 'sell_now' ? (
                      <Flame className="w-3 h-3" />
                    ) : (
                      <Snowflake className="w-3 h-3" />
                    )}
                    {op.badge[lang]}
                  </span>
                </div>

                {/* Tiny Info Row + Actions */}
                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600">
                    <span className="bg-slate-100/90 px-2 py-0.5 rounded-full">
                      {item.status === 'listed'
                        ? lang === 'ta'
                          ? '🏷️ விற்க'
                          : '🏷️ For Sale'
                        : lang === 'ta'
                        ? '❄️ சேமிப்பு'
                        : '❄️ Stored'}
                    </span>
                    <span className="text-emerald-800">{op.windowLabel[lang]}</span>
                    <span className="text-red-700">~{op.lossPct}%</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {item.status === 'harvested' && (
                      <button
                        type="button"
                        onClick={() => onMoveToStore(item.id)}
                        aria-label="Move to store"
                        title="Store"
                        className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center"
                      >
                        <Snowflake className="w-4 h-4" />
                      </button>
                    )}

                    {item.status !== 'listed' ? (
                      <button
                        type="button"
                        onClick={() => onListForSale(item)}
                        aria-label="Sell now"
                        title="Sell"
                        className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center"
                      >
                        <Tag className="w-4 h-4" />
                      </button>
                    ) : (
                      <span
                        title="Listed"
                        className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => onDeleteStock(item.id)}
                      className="w-8 h-8 rounded-xl text-slate-400 hover:text-red-600 flex items-center justify-center"
                      aria-label="Remove stock item"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
