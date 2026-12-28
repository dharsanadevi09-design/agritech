import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, X, Send, Sparkles, PlayCircle } from 'lucide-react';
import { HarvestInput, Language } from '../types';
import { parseVoiceCommand, ParsedCommand } from '../engine/voiceParser';
import { startVoiceCapture } from '../services/speech';

interface VoiceAssistantModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  currentInput: HarvestInput;
  onExecuteCommand: (cmd: ParsedCommand) => void;
}

const QUICK_CMDS = [
  'nooru crate thakkali, 12 hour delay',
  '1 ton onion, cold storage',
  '6 hours late aana enna aagum?',
  'tamil la sollu',
  'Open expert mode',
  'Show map',
];

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  open,
  onClose,
  lang,
  currentInput,
  onExecuteCommand,
}) => {
  const [text, setText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [stopFn, setStopFn] = useState<(() => void) | null>(null);
  const [feedback, setFeedback] = useState('');
  const [simulating, setSimulating] = useState(false);
  const latestTextRef = useRef('');

  useEffect(() => {
    latestTextRef.current = text;
  }, [text]);

  if (!open) return null;

  const runCommand = (raw: string) => {
    if (!raw.trim()) return;
    const cmd = parseVoiceCommand(raw, currentInput);
    setFeedback(cmd.summaryText);
    onExecuteCommand(cmd);
    setTimeout(() => {
      onClose();
      setText('');
      setFeedback('');
      setSimulating(false);
    }, 950);
  };

  // Animated voice demo simulator (works even on PCs without a mic!)
  const simulateVoice = (phrase: string) => {
    setSimulating(true);
    setFeedback(lang === 'ta' ? 'கேட்கிறது...' : 'Listening...');
    let idx = 0;
    const timer = setInterval(() => {
      idx += 3;
      const slice = phrase.slice(0, idx);
      setText(slice);
      if (idx >= phrase.length) {
        clearInterval(timer);
        setSimulating(false);
        setTimeout(() => runCommand(phrase), 350);
      }
    }, 45);
  };

  const toggleMic = () => {
    if (isListening) {
      stopFn?.();
      setIsListening(false);
      return;
    }
    setIsListening(true);
    setFeedback('');
    setText('');
    const stop = startVoiceCapture(
      lang,
      (transcript) => setText(transcript),
      () => {
        setIsListening(false);
        setStopFn(null);
        // Smart auto-execute right after speaker finishes!
        if (latestTextRef.current.trim().length > 2) {
          setTimeout(() => runCommand(latestTextRef.current), 450);
        }
      },
      (msg) => setFeedback(msg)
    );
    setStopFn(() => stop);
  };

  const activeWave = isListening || simulating;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end justify-center p-3">
      <div className="w-full max-w-[440px] bg-white rounded-3xl p-5 shadow-2xl flex flex-col gap-3.5 screen-enter">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                AgriSense Smart Voice AI
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                Auto-runs • English, Tanglish &amp; Tamil numbers
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              stopFn?.();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mic + Equalizer Visualizer */}
        <div className="flex flex-col items-center py-1.5">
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

          {/* Animated Wave Bars */}
          <div className="h-5 flex items-center gap-1 mt-2.5">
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
                  ? 'மைக் அழுத்தி பேசுங்கள் — தானாக இயங்கும்!'
                  : 'Tap mic & speak — auto-calculates when done!'}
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
            placeholder='e.g. "nooru crate thakkali, 12 hrs delay"'
            className="flex-1 bg-slate-100 border border-slate-200 focus:border-emerald-600 outline-none rounded-2xl px-3.5 py-2.5 text-sm font-medium"
          />
          <button
            onClick={() => runCommand(text)}
            className="w-11 h-11 rounded-2xl bg-[#123526] text-white flex items-center justify-center shrink-0 active:scale-95"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

        {feedback && (
          <div className="text-xs font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-center">
            {feedback}
          </div>
        )}

        {/* Quick Voice Demo chips (simulate live speech even without PC mic!) */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[10.5px] font-bold text-slate-400 uppercase flex items-center gap-1">
            <PlayCircle className="w-3.5 h-3.5 text-emerald-600" />
            No mic? Tap to simulate voice command:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_CMDS.map((q) => (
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
