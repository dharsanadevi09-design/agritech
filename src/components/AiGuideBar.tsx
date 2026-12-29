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
          en: `Hi ${farmerName}! Which crop are you selling today?`,
          ta: `வணக்கம் ${farmerName}! இன்று எந்த பயிர் விற்கிறீர்கள்?`,
        },
        chips: [
          { label: { en: `${crop.name.en} rate?`, ta: `${crop.name.ta} விலை?` }, command: `${district.name} ${crop.name.en} rate` },
          { label: { en: '64 crops', ta: '64 பயிர்கள்' }, command: 'open market' },
          { label: { en: 'Rain risk?', ta: 'மழை அபாயம்?' }, command: 'loss risk' },
        ],
      };
    case 'market':
      return {
        id: `market-${district.id}`,
        question: {
          en: `Tap any crop to check today’s price & profit.`,
          ta: `விலை & லாபம் பார்க்க எந்த பயிரையும் தட்டவும்.`,
        },
        chips: [
          { label: { en: 'Jasmine', ta: 'மல்லிகை' }, command: `${district.name} jasmine rate` },
          { label: { en: 'Mango', ta: 'மாம்பழம்' }, command: `${district.name} mango rate` },
          { label: { en: 'Onion', ta: 'வெங்காயம்' }, command: `${district.name} onion rate` },
        ],
      };
    case 'plan':
      return viewMode === 'expert'
        ? {
            id: `plan-expert-${crop.id}`,
            question: {
              en: `Try the sliders or check ${crop.name.en} price trends.`,
              ta: `${crop.name.ta} விலை & லாப சார்ட்டை பாருங்கள்.`,
            },
            chips: [
              { label: { en: '12 hr delay', ta: '12 மணி தாமதம்' }, command: `${crop.name.en} 12 hour delay` },
              { label: { en: 'No cold store', ta: 'குளிர் இல்லை' }, command: 'no cold store' },
              { label: { en: 'Simple mode', ta: 'எளிய முறை' }, command: 'farmer mode' },
            ],
          }
        : {
            id: `plan-farmer-${crop.id}-${crates}`,
            question: {
              en: `Sell ${crop.name.en} today or store it?`,
              ta: `${crop.name.ta} இன்று விற்கலாமா, சேமிக்கலாமா?`,
            },
            chips: [
              { label: { en: 'What if late?', ta: 'தாமதம் ஆனால்?' }, command: '6 hours late' },
              { label: { en: 'Find buyers', ta: 'வாங்குபவர்' }, command: 'match buyers' },
              { label: { en: 'Charts', ta: 'சார்ட்' }, command: 'expert mode' },
            ],
          };
    case 'map':
      return {
        id: `map-${district.id}`,
        question: {
          en: `Tap any mandi or market pin for price & route.`,
          ta: `விலை & வழி பார்க்க வரைபட பின்னை தட்டவும்.`,
        },
        chips: [
          { label: { en: 'Cold store', ta: 'குளிர் சேமிப்பு' }, command: 'cold storage' },
          { label: { en: 'Delay risk', ta: 'பாதை அபாயம்' }, command: 'loss risk' },
          { label: { en: 'Buyers', ta: 'வாங்குபவர்' }, command: 'match buyers' },
        ],
      };
    case 'match':
      return {
        id: `match-${crop.id}-${district.id}`,
        question: {
          en: `Call a trusted buyer for ${crop.name.en}.`,
          ta: `${crop.name.ta} விற்க நம்பகமான வாங்குபவரை அழைக்கவும்.`,
        },
        chips: [
          { label: { en: 'Best payout', ta: 'அதிக தொகை' }, command: `${district.name} ${crop.name.en} rate` },
          { label: { en: 'Charts', ta: 'சார்ட்' }, command: 'expert mode' },
          { label: { en: 'Map', ta: 'வரைபடம்' }, command: 'show map' },
        ],
      };
    case 'profile':
      return {
        id: `profile-${district.id}`,
        question: {
          en: `Change your district or saved sale price here.`,
          ta: `மாவட்டம் அல்லது விற்ற விலையை இங்கே மாற்றலாம்.`,
        },
        chips: [
          { label: { en: 'Madurai', ta: 'மதுரை' }, command: 'Madurai' },
          { label: { en: 'Salem', ta: 'சேலம்' }, command: 'Salem' },
          { label: { en: 'Savings', ta: 'சேமிப்பு' }, command: `${crop.name.en} rate` },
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
      (transcript) => {
        latestDraftRef.current = transcript;
        setDraft(transcript);
      },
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
      className="glass-card border-2 border-emerald-300/60 rounded-2xl p-2.5 flex flex-col gap-2 screen-enter mb-3"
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
