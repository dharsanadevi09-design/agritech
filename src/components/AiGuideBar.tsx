import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, VolumeX, Sparkles, X, Send, RotateCcw } from 'lucide-react';
import { AppTab, CropInfo, DistrictInfo, Language, ViewMode } from '../types';
import { speakText, startVoiceCapture, stopSpeaking } from '../services/speech';

export interface AiPromptItem {
  id: string;
  question: { en: string; ta: string };
  chips: { label: { en: string; ta: string }; command: string }[];
}

export interface ChatTurn {
  role: 'ai' | 'user';
  text: string;
  source?: 'gemini_live' | 'local';
}

interface AiGuideBarProps {
  prompt: AiPromptItem;
  lang: Language;
  autoSpeak: boolean;
  onToggleAutoSpeak: () => void;
  onUserReply: (
    message: string
  ) => Promise<{ reply: string; source: 'gemini_live' | 'local'; reason?: string }>;
  onOpenFullVoice: () => void;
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

/**
 * Passive-until-replied AI Guide Bar:
 * - Asks a friendly question on each page.
 * - If the user DOES NOT respond: does NOTHING (quiet, zero nagging).
 * - If the user DOES respond (via chip, inline mic, or inline text):
 *   continues the live multi-turn conversation right inside this card!
 */
export const AiGuideBar: React.FC<AiGuideBarProps> = ({
  prompt,
  lang,
  autoSpeak,
  onToggleAutoSpeak,
  onUserReply,
  onOpenFullVoice,
}) => {
  const [hiddenId, setHiddenId] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [showInput, setShowInput] = useState(false);
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState('');
  const stopRef = useRef<(() => void) | null>(null);
  const latestDraftRef = useRef('');
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    latestDraftRef.current = draft;
  }, [draft]);

  // Reset cleanly on new page context (only starts quiet — never auto-replies!)
  useEffect(() => {
    setHiddenId('');
    setTurns([]);
    setShowInput(false);
    setDraft('');
    setMicNote('');
    if (listening) {
      stopRef.current?.();
      setListening(false);
    }
  }, [prompt.id]);

  // Smoothly scroll conversation thread to latest reply when chatting
  useEffect(() => {
    if (turns.length > 0) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [turns.length, thinking]);

  if (hiddenId === prompt.id) return null;

  const handleReplay = () => {
    const textToSpeak = turns.length > 0 ? turns[turns.length - 1].text : prompt.question[lang];
    setSpeaking(true);
    speakText(textToSpeak, lang, () => setSpeaking(false));
  };

  const sendReply = async (rawMessage: string) => {
    const clean = rawMessage.trim();
    if (!clean || thinking) return;

    setDraft('');
    setMicNote('');
    setShowInput(true);
    setTurns((prev) => [...prev, { role: 'user', text: clean }]);
    setThinking(true);

    try {
      const result = await onUserReply(clean);
      const replyText = result.reply
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/\*(.*?)\*/g, '$1')
        .replace(/^#+\s*/gm, '')
        .replace(/`([^`]*)`/g, '$1')
        .trim();

      setTurns((prev) => [...prev, { role: 'ai', text: replyText, source: result.source }]);
    } finally {
      setThinking(false);
    }
  };

  const toggleInlineMic = () => {
    if (listening) {
      stopRef.current?.();
      setListening(false);
      return;
    }
    setShowInput(true);
    setMicNote('');
    setDraft('');
    setListening(true);
    stopRef.current = startVoiceCapture(
      lang,
      (transcript) => setDraft(transcript),
      () => {
        setListening(false);
        stopRef.current = null;
        if (latestDraftRef.current.trim().length > 1) {
          void sendReply(latestDraftRef.current);
        }
      },
      (errMsg) => setMicNote(errMsg)
    );
  };

  const inConversation = turns.length > 0 || showInput;

  return (
    <div
      key={prompt.id}
      className="bg-white/95 border-2 border-emerald-300/90 rounded-2xl p-2.5 shadow-sm flex flex-col gap-2 screen-enter mb-3"
    >
      {/* Header + 1st Question */}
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
              {speaking && (
                <span className="text-emerald-600 animate-pulse">
                  • {lang === 'ta' ? 'பேசுகிறது' : 'Speaking'}
                </span>
              )}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {inConversation && (
                <button
                  type="button"
                  onClick={() => {
                    setTurns([]);
                    setShowInput(false);
                    setDraft('');
                    setMicNote('');
                  }}
                  title="Reset chat"
                  className="w-6 h-6 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={handleReplay}
                title="Hear question"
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
                title={autoSpeak ? 'Auto voice ON (tap to mute)' : 'Auto voice OFF'}
                className={`h-6 px-2 rounded-full flex items-center gap-1 text-[9.5px] font-extrabold transition ${
                  autoSpeak
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-500 hover:bg-emerald-100'
                }`}
              >
                {autoSpeak ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                <span>{autoSpeak ? (lang === 'ta' ? 'தானியங்கி' : 'AUTO') : (lang === 'ta' ? 'நிறுத்தம்' : 'OFF')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setHiddenId(prompt.id);
                }}
                title="Dismiss"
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

      {/* Multi-turn Conversation Thread — ONLY opens if user actually replies! */}
      {turns.length > 0 && (
        <div className="max-h-44 overflow-y-auto flex flex-col gap-1.5 bg-[#F4F9F5] border border-emerald-100 rounded-xl p-2">
          {turns.map((turn, idx) => (
            <div
              key={idx}
              className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-3 py-1.5 text-[12px] font-semibold leading-relaxed whitespace-pre-line break-words ${
                  turn.role === 'user'
                    ? 'bg-[#123526] text-white rounded-br-sm'
                    : 'bg-white text-slate-900 border border-emerald-200 rounded-bl-sm shadow-sm'
                }`}
              >
                {turn.role === 'ai' && turn.source === 'gemini_live' && (
                  <span className="block text-[9px] font-extrabold text-emerald-700 uppercase mb-0.5">
                    ✨ {lang === 'ta' ? 'ஜெமினி AI நேரடி' : 'Gemini AI Live'}
                  </span>
                )}
                {turn.text}
              </div>
            </div>
          ))}
          {thinking && (
            <div className="text-[11px] font-bold text-emerald-700 px-2 animate-pulse">
              ✨ {lang === 'ta' ? 'பதில் தயாராகிறது...' : 'Thinking...'}
            </div>
          )}
          <div ref={threadEndRef} />
        </div>
      )}

      {/* Optional inline reply box (opens when user replies or taps Reply/Mic) */}
      {inConversation && (
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleInlineMic}
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition ${
                listening ? 'bg-red-600 text-white animate-pulse' : 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
              }`}
              title="Speak follow-up"
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void sendReply(draft)}
              placeholder={
                listening
                  ? lang === 'ta'
                    ? 'கேட்கிறது...'
                    : 'Listening...'
                  : lang === 'ta'
                  ? 'தொடர்ந்து கேளுங்கள்...'
                  : 'Ask a follow-up question...'
              }
              className="flex-1 bg-slate-100 border border-slate-200 focus:border-emerald-600 outline-none rounded-xl px-3 py-2 text-xs font-medium"
            />
            <button
              type="button"
              onClick={() => void sendReply(draft)}
              disabled={thinking || !draft.trim()}
              className="w-9 h-9 rounded-xl bg-[#123526] disabled:opacity-40 text-white flex items-center justify-center shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
          {micNote && (
            <p className="text-[10.5px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
              {micNote}
            </p>
          )}
        </div>
      )}

      {/* Action / Quick Reply Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        <button
          type="button"
          onClick={() => {
            if (listening) {
              stopRef.current?.();
              setListening(false);
            } else {
              toggleInlineMic();
            }
          }}
          className={`shrink-0 inline-flex items-center gap-1 text-[10.5px] font-extrabold px-2.5 py-1 rounded-full active:scale-95 transition ${
            listening ? 'bg-red-600 text-white' : 'bg-[#123526] text-white'
          }`}
        >
          <Mic className="w-3 h-3 text-amber-300" />
          {listening
            ? lang === 'ta'
              ? 'நிறுத்து'
              : 'Stop'
            : lang === 'ta'
            ? 'பதில் சொல்'
            : 'Reply'}
        </button>
        {!inConversation &&
          prompt.chips.map((chip) => (
            <button
              key={chip.command}
              type="button"
              onClick={() => void sendReply(chip.command)}
              className="shrink-0 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-950 text-[10.5px] font-bold px-2.5 py-1 rounded-full transition"
            >
              {chip.label[lang]}
            </button>
          ))}
        {!inConversation && (
          <button
            type="button"
            onClick={() => setShowInput(true)}
            className="shrink-0 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-bold px-2.5 py-1 rounded-full transition"
          >
            {lang === 'ta' ? 'டைப்' : 'Type'}
          </button>
        )}
        {inConversation && (
          <button
            type="button"
            onClick={onOpenFullVoice}
            className="shrink-0 bg-emerald-50 border border-emerald-200 text-emerald-900 text-[10.5px] font-bold px-2.5 py-1 rounded-full"
          >
            {lang === 'ta' ? 'பெரிய மைக்' : 'Full Voice Mode'}
          </button>
        )}
      </div>
    </div>
  );
};
