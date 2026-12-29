import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, X, Send, Sparkles, PlayCircle, Volume2 } from 'lucide-react';
import { HarvestInput, Language } from '../types';
import { parseVoiceCommand, ParsedCommand } from '../engine/voiceParser';
import { speakText, startVoiceCapture, stopSpeaking } from '../services/speech';

interface VoiceAssistantModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  currentInput: HarvestInput;
  districtName: string;
  rateSource: 'live_agmarknet' | 'estimated';
  onExecuteCommand: (
    cmd: ParsedCommand,
    rawQuestion: string
  ) => Promise<{ reply: string; source: 'gemini_live' | 'local'; reason?: string }>;
}

const QUICK_CMDS: Record<Language, string[]> = {
  en: [
    'Madurai jasmine rate',
    'Nilgiris carrot 12 hr delay',
    'Theni grapes 1 ton',
    'Krishnagiri mango',
    'Show charts',
  ],
  ta: [
    'மதுரை மல்லிகை விலை',
    'நீலகிரி கேரட் 12 மணி தாமதம்',
    'தேனி திராட்சை 1 டன்',
    'கிருஷ்ணகிரி மாம்பழம்',
    'சார்ட் காட்டு',
  ],
};

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  open,
  onClose,
  lang,
  currentInput,
  districtName,
  rateSource,
  onExecuteCommand,
}) => {
  const [text, setText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  const [feedback, setFeedback] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [aiSource, setAiSource] = useState<'gemini_live' | 'local'>('local');
  const [aiReason, setAiReason] = useState('');
  const [thinking, setThinking] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const latestTextRef = useRef('');

  useEffect(() => {
    latestTextRef.current = text;
  }, [text]);

  useEffect(() => {
    if (!open) {
      stopRef.current?.();
      stopRef.current = null;
      stopSpeaking();
      setIsListening(false);
      setSimulating(false);
    }
    return () => {
      stopRef.current?.();
      stopRef.current = null;
    };
  }, [open]);

  if (!open) return null;

  const cleanDisplayText = (raw: string) =>
    raw
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/^#+\s*/gm, '')
      .replace(/`([^`]*)`/g, '$1')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

  const runCommand = async (raw: string) => {
    if (!raw.trim()) return;
    const cmd = parseVoiceCommand(raw, currentInput);
    setFeedback(cmd.summaryText);
    setThinking(true);
    setSimulating(false);
    try {
      const result = await onExecuteCommand(cmd, raw);
      setAiReply(cleanDisplayText(result.reply));
      setAiSource(result.source);
      setAiReason(result.reason || '');
      setText('');
    } finally {
      setThinking(false);
    }
  };

  const simulateVoice = (phrase: string) => {
    setSimulating(true);
    setAiReply('');
    setFeedback(lang === 'ta' ? 'கேட்கிறது...' : 'Listening...');
    let idx = 0;
    const timer = setInterval(() => {
      idx += 3;
      const slice = phrase.slice(0, idx);
      setText(slice);
      if (idx >= phrase.length) {
        clearInterval(timer);
        setSimulating(false);
        setTimeout(() => runCommand(phrase), 260);
      }
    }, 35);
  };

  const toggleMic = () => {
    if (isListening) {
      stopRef.current?.();
      stopRef.current = null;
      setIsListening(false);
      return;
    }
    setIsListening(true);
    setFeedback('');
    setAiReply('');
    setText('');
    stopRef.current = startVoiceCapture(
      lang,
      (transcript) => {
        latestTextRef.current = transcript;
        setText(transcript);
      },
      () => {
        setIsListening(false);
        stopRef.current = null;
        if (latestTextRef.current.trim().length > 1) {
          const captured = latestTextRef.current;
          setTimeout(() => runCommand(captured), 200);
        }
      },
      (msg) => setFeedback(msg)
    );
  };

  const activeWave = isListening || simulating;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end justify-center p-3">
      <div className="w-full max-w-[440px] max-h-[88vh] overflow-y-auto bg-white rounded-3xl p-5 shadow-2xl flex flex-col gap-3 screen-enter">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/app-icon-192.png"
              alt="AgriSense AI"
              className="w-9 h-9 rounded-xl border border-emerald-200 p-0.5 object-contain"
            />
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                {lang === 'ta' ? 'AgriSense குரல் AI' : 'AgriSense Smart Voice AI'}
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                {districtName} •{' '}
                {rateSource === 'live_agmarknet'
                  ? lang === 'ta'
                    ? '🟢 நேரடி விலை'
                    : '🟢 Live Agmarknet'
                  : lang === 'ta'
                  ? '🟡 மதிப்பீடு விலை'
                  : '🟡 Est. Rates'}{' '}
                • {lang === 'ta' ? 'ஜெமினி தயார்' : 'Gemini Ready'}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              stopRef.current?.();
              stopRef.current = null;
              stopSpeaking();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mic + Equalizer Visualizer */}
        <div className="flex flex-col items-center py-1">
          <div className="relative flex items-center justify-center">
            {activeWave && (
              <>
                <span className="mic-ring absolute w-20 h-20 rounded-full bg-emerald-400/50" />
                <span
                  className="mic-ring absolute w-20 h-20 rounded-full bg-amber-300/35"
                  style={{ animationDelay: '0.45s' }}
                />
              </>
            )}
            <button
              onClick={toggleMic}
              className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center text-white shadow-xl transition active:scale-95 ${
                activeWave
                  ? 'bg-red-600'
                  : 'bg-gradient-to-br from-[#123526] via-[#1B5E3F] to-[#10B981]'
              }`}
            >
              {activeWave ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
            </button>
          </div>

          <div className="h-5 flex items-center gap-1 mt-2">
            {activeWave ? (
              [0, 1, 2, 3, 4, 5, 6].map((i) => (
                <span
                  key={i}
                  className="wave-bar w-1.5 h-4 rounded-full bg-emerald-500"
                  style={{ animationDelay: `${i * 0.1}s` }}
                />
              ))
            ) : (
              <span className="text-xs font-bold text-slate-600">
                {lang === 'ta'
                  ? 'மாவட்டம், விலை, கிரேட் எதுவும் பேசுங்கள்!'
                  : 'Say district, rate, crates, or "tamil la sollu"'}
              </span>
            )}
          </div>
        </div>

        {/* Text fallback input */}
        <div className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && runCommand(text)}
            placeholder={
              lang === 'ta'
                ? 'எ.கா: "மதுரை தக்காளி விலை" அல்லது "சேலம்"'
                : 'e.g. "Madurai tomato rate" or "Salem"'
            }
            className="flex-1 bg-slate-100 border border-slate-200 focus:border-emerald-600 outline-none rounded-2xl px-3.5 py-2.5 text-sm font-medium"
          />
          <button
            onClick={() => runCommand(text)}
            className="w-11 h-11 rounded-2xl bg-[#123526] text-white flex items-center justify-center shrink-0 active:scale-95"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

        {/* Smart AI Reply Bubble */}
        {thinking && !aiReply && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 text-center text-xs font-bold text-emerald-800 animate-pulse">
            ✨ {lang === 'ta' ? 'ஜெமினி AI பதில் தயாராகிறது...' : 'Asking AgriSense Gemini AI...'}
          </div>
        )}
        {aiReply && (
          <div className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-3.5 flex flex-col gap-2.5 shadow-sm">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-900 uppercase tracking-wide">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  {aiSource === 'gemini_live'
                    ? lang === 'ta'
                      ? 'ஜெமினி AI நேரடி'
                      : 'Gemini AI Live'
                    : lang === 'ta'
                    ? 'AgriSense AI'
                    : 'AgriSense Smart AI'}
                </span>
                {feedback && (
                  <span className="text-[11px] font-semibold text-emerald-700 break-words">
                    {feedback}
                  </span>
                )}
              </div>
              <button
                onClick={() => speakText(aiReply, lang)}
                className="inline-flex items-center gap-1 text-[11px] font-bold bg-white hover:bg-emerald-100 text-emerald-900 px-2.5 py-1 rounded-full border border-emerald-200 shrink-0 transition"
              >
                <Volume2 className="w-3.5 h-3.5" /> {lang === 'ta' ? 'கேள்' : 'Hear'}
              </button>
            </div>
            <div className="bg-white/90 border border-emerald-100 rounded-xl px-3.5 py-2.5 max-h-48 overflow-y-auto">
              <p className="text-[13.5px] font-semibold text-slate-900 leading-[1.65] whitespace-pre-line break-words">
                {aiReply}
              </p>
            </div>
            {aiSource !== 'gemini_live' && aiReason && (
              <div className="text-[10.5px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 break-words">
                Fallback note: {aiReason}
              </div>
            )}
            <button
              onClick={() => {
                setAiReply('');
                setText('');
                setFeedback('');
                onClose();
              }}
              className="w-full py-2.5 rounded-xl bg-[#123526] hover:bg-[#1B4D37] text-white text-xs font-extrabold transition"
            >
              {lang === 'ta' ? 'முடிந்தது — திரையை பார்க்கவும்' : 'Done — View Updated Screen'}
            </button>
          </div>
        )}

        {!aiReply && feedback && (
          <div className="text-xs font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-center">
            {feedback}
          </div>
        )}

        {/* Quick Voice Demo chips */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[10.5px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <PlayCircle className="w-3.5 h-3.5 text-emerald-600" />
            {lang === 'ta'
              ? 'குரல் கட்டளையை சோதிக்க தட்டவும்:'
              : 'Tap to simulate voice command:'}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_CMDS[lang].map((q) => (
              <button
                key={q}
                onClick={() => simulateVoice(q)}
                className="text-[11px] font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 px-2.5 py-1.5 rounded-full transition"
              >
                “{q}”
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
