import React, { useEffect, useState } from 'react';
import { Mic, Volume2, VolumeX, Sparkles, X } from 'lucide-react';
import { AppTab, CropInfo, DistrictInfo, Language, ViewMode } from '../types';
import { speakText, stopSpeaking } from '../services/speech';

export interface AiPromptItem {
  id: string;
  question: { en: string; ta: string };
  chips: { label: { en: string; ta: string }; command: string }[];
}

interface AiGuideBarProps {
  prompt: AiPromptItem;
  lang: Language;
  autoSpeak: boolean;
  onToggleAutoSpeak: () => void;
  onQuickAnswer: (command: string) => void;
  onOpenMic: () => void;
}

export function buildContextualPrompt(
  tab: AppTab,
  viewMode: ViewMode,
  district: DistrictInfo,
  crop: CropInfo,
  crates: number,
  farmerName: string,
  lastAction?: string
): AiPromptItem {
  if (lastAction) {
    return {
      id: `act-${lastAction}-${crop.id}-${district.id}`,
      question: {
        en: `${lastAction} — What would you like to check next for ${crop.name.en} in ${district.name}?`,
        ta: `${lastAction} — ${district.nameTa} ${crop.name.ta}-க்கு அடுத்து என்ன பார்க்க வேண்டும்?`,
      },
      chips: [
        { label: { en: 'Check profit plan', ta: 'லாப திட்டம்' }, command: `${crates} crate ${crop.name.en}` },
        { label: { en: 'Best buyer?', ta: 'சிறந்த வாங்குபவர்' }, command: 'match buyers' },
        { label: { en: 'Check rate', ta: 'இன்றைய விலை' }, command: `${district.name} ${crop.name.en} rate` },
      ],
    };
  }

  switch (tab) {
    case 'home':
      return {
        id: `home-${district.id}-${crop.id}`,
        question: {
          en: `Vanakkam ${farmerName}! Which crop are you planning to sell in ${district.name} today?`,
          ta: `வணக்கம் ${farmerName}! இன்று ${district.nameTa} மண்டியில் எந்த பயிரை விற்கப் போகிறீர்கள்?`,
        },
        chips: [
          { label: { en: `${crop.name.en} rate?`, ta: `${crop.name.ta} விலை?` }, command: `${district.name} ${crop.name.en} rate` },
          { label: { en: 'See 64 crops', ta: '64 பயிர்கள்' }, command: 'open market' },
          { label: { en: 'Rain risk?', ta: 'மழை அபாயம்?' }, command: 'loss risk' },
        ],
      };
    case 'market':
      return {
        id: `market-${district.id}`,
        question: {
          en: `Looking for Fruits, Vegetables, or Flowers? Tap any crop or tell me which rate to check!`,
          ta: `பழங்கள், காய்கறிகள் அல்லது பூக்கள் தேடுகிறீர்களா? எந்த பயிரின் விலை வேண்டும்?`,
        },
        chips: [
          { label: { en: 'Jasmine rate', ta: 'மல்லிகை விலை' }, command: `${district.name} jasmine rate` },
          { label: { en: 'Mango rate', ta: 'மாம்பழம் விலை' }, command: `${district.name} mango rate` },
          { label: { en: 'Onion rate', ta: 'வெங்காயம் விலை' }, command: `${district.name} onion rate` },
        ],
      };
    case 'plan':
      return viewMode === 'expert'
        ? {
            id: `plan-expert-${crop.id}`,
            question: {
              en: `Expert Mode ready for ${crop.name.en}! Want to test a truck delay or cold-storage scenario?`,
              ta: `${crop.name.ta} நிபுணர் பகுப்பாய்வு தயார்! லாரி தாமதம் அல்லது குளிர் சேமிப்பு சோதிக்கலாமா?`,
            },
            chips: [
              { label: { en: '12 hr delay test', ta: '12 மணி தாமதம்' }, command: `${crop.name.en} 12 hour delay` },
              { label: { en: 'No cold store', ta: 'குளிர் இல்லை' }, command: 'no cold store' },
              { label: { en: 'Simple mode', ta: 'எளிய முறை' }, command: 'farmer mode' },
            ],
          }
        : {
            id: `plan-farmer-${crop.id}-${crates}`,
            question: {
              en: `You have ${crates} ${crop.unitLabel.en} of ${crop.name.en}. Should we sell today or hold in cold storage?`,
              ta: `உங்களிடம் ${crates} ${crop.unitLabel.ta} ${crop.name.ta} உள்ளது. இன்று விற்கலாமா, குளிர் சேமிப்பில் வைக்கலாமா?`,
            },
            chips: [
              { label: { en: 'What if late?', ta: 'தாமதம் ஆனால்?' }, command: '6 hours late' },
              { label: { en: 'Find buyers', ta: 'வாங்குபவர்கள்' }, command: 'match buyers' },
              { label: { en: 'Show charts', ta: 'சார்ட் காட்டு' }, command: 'expert mode' },
            ],
          };
    case 'map':
      return {
        id: `map-${district.id}`,
        question: {
          en: `Need the nearest Cold Storage or safest route from ${district.name} without delay loss?`,
          ta: `${district.nameTa}-லிருந்து அருகில் உள்ள குளிர் சேமிப்பு அல்லது பாதுகாப்பான பாதை வேண்டுமா?`,
        },
        chips: [
          { label: { en: 'Cold store info', ta: 'குளிர் சேமிப்பு' }, command: 'cold storage' },
          { label: { en: 'Route delay risk', ta: 'பாதை அபாயம்' }, command: 'loss risk' },
          { label: { en: 'Top buyers', ta: 'சிறந்த வாங்குபவர்' }, command: 'match buyers' },
        ],
      };
    case 'match':
      return {
        id: `match-${crop.id}-${district.id}`,
        question: {
          en: `Ready to contact a buyer for ${crop.name.en}? Do you prefer fast pickup or highest payout?`,
          ta: `${crop.name.ta} விற்க தயாரா? விரைவான பிக்கப் வேண்டுமா அல்லது அதிக விலையா?`,
        },
        chips: [
          { label: { en: 'Best payout', ta: 'அதிக தொகை' }, command: `${district.name} ${crop.name.en} rate` },
          { label: { en: 'Back to charts', ta: 'சார்ட் பார்க்க' }, command: 'expert mode' },
          { label: { en: 'Open map', ta: 'வரைபடம்' }, command: 'show map' },
        ],
      };
    case 'profile':
      return {
        id: `profile-${district.id}`,
        question: {
          en: `Want to switch your district, log an actual sale price, or update your main crop?`,
          ta: `மாவட்டம் மாற்ற வேண்டுமா, விற்ற விலையை பதிவு செய்ய வேண்டுமா?`,
        },
        chips: [
          { label: { en: 'Switch to Madurai', ta: 'மதுரை மாற்று' }, command: 'Madurai' },
          { label: { en: 'Switch to Salem', ta: 'சேலம் மாற்று' }, command: 'Salem' },
          { label: { en: 'Check savings', ta: 'லாபம் பார்' }, command: `${crop.name.en} rate` },
        ],
      };
  }
}

export const AiGuideBar: React.FC<AiGuideBarProps> = ({
  prompt,
  lang,
  autoSpeak,
  onToggleAutoSpeak,
  onQuickAnswer,
  onOpenMic,
}) => {
  const [hiddenId, setHiddenId] = useState('');
  const [speaking, setSpeaking] = useState(false);

  // Reset hidden state when moving to a new page/context
  useEffect(() => {
    setHiddenId('');
  }, [prompt.id]);

  if (hiddenId === prompt.id) return null;

  const handleReplay = () => {
    setSpeaking(true);
    speakText(prompt.question[lang], lang, () => setSpeaking(false));
  };

  return (
    <div
      key={prompt.id}
      className="bg-white/95 border-2 border-emerald-300/90 rounded-2xl p-2.5 shadow-sm flex flex-col gap-2 screen-enter mb-3"
    >
      <div className="flex items-start gap-2">
        <img
          src="/app-icon-192.png"
          alt="AgriSense AI"
          className={`w-8 h-8 rounded-xl bg-emerald-50 border p-0.5 object-contain shrink-0 mt-0.5 ${
            autoSpeak ? 'border-emerald-500 ring-2 ring-emerald-200' : 'border-emerald-200'
          }`}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-800 uppercase tracking-wide">
              <Sparkles className="w-3 h-3" />
              {lang === 'ta' ? 'AI குரல் வழிகாட்டி' : 'AI Voice Guide'}
              {speaking && <span className="text-emerald-600 animate-pulse">• Speaking</span>}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReplay}
                title="Replay question"
                className="text-[9.5px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full"
              >
                {lang === 'ta' ? 'கேள்' : 'Hear'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (autoSpeak) {
                    stopSpeaking();
                    setSpeaking(false);
                    onToggleAutoSpeak();
                  } else {
                    onToggleAutoSpeak();
                    handleReplay();
                  }
                }}
                title={autoSpeak ? 'Auto voice ON (tap to mute)' : 'Auto voice OFF (tap to enable)'}
                className={`h-6 px-2 rounded-full flex items-center gap-1 text-[9.5px] font-extrabold transition ${
                  autoSpeak
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-500 hover:bg-emerald-100'
                }`}
              >
                {autoSpeak ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                <span>{autoSpeak ? 'AUTO' : 'OFF'}</span>
              </button>
              <button
                type="button"
                onClick={() => setHiddenId(prompt.id)}
                title="Hide tip"
                className="w-6 h-6 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
          <p className="text-[12.5px] font-bold text-slate-900 leading-snug mt-0.5">
            {prompt.question[lang]}
          </p>
        </div>
      </div>

      {/* Instant 1-Tap Farmer Reply Chips + Voice Mic */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        <button
          type="button"
          onClick={onOpenMic}
          className="shrink-0 inline-flex items-center gap-1 bg-[#123526] text-white text-[10.5px] font-extrabold px-2.5 py-1 rounded-full active:scale-95"
        >
          <Mic className="w-3 h-3 text-amber-300" />
          {lang === 'ta' ? 'பதில் சொல்' : 'Speak'}
        </button>
        {prompt.chips.map((chip) => (
          <button
            key={chip.command}
            type="button"
            onClick={() => onQuickAnswer(chip.command)}
            className="shrink-0 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-950 text-[10.5px] font-bold px-2.5 py-1 rounded-full transition"
          >
            {chip.label[lang]}
          </button>
        ))}
      </div>
    </div>
  );
};
