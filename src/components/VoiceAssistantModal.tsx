import React, { useState } from 'react';
import { Mic, MicOff, X, Send, Sparkles } from 'lucide-react';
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
  '80 crate tomato, 12 hour delay',
  '6 hours late aana enna aagum?',
  '50 bags onion, cold storage',
  'Show map',
  'Open expert mode',
  'Match buyers',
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
    }, 900);
  };

  const toggleMic = () => {
    if (isListening) {
      stopFn?.();
      setIsListening(false);
      return;
    }
    setIsListening(true);
    setFeedback('');
    const stop = startVoiceCapture(
      lang,
      (transcript) => setText(transcript),
      () => {
        setIsListening(false);
        setStopFn(null);
      },
      (msg) => setFeedback(msg)
    );
    setStopFn(() => stop);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end justify-center p-3">
      <div className="w-full max-w-[440px] bg-white rounded-3xl p-5 shadow-2xl flex flex-col gap-3.5 animate-in slide-in-from-bottom">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                AgriSense Voice Assistant
              </h3>
              <p className="text-[11px] text-slate-500 font-medium">
                English, Tanglish or Tamil supported
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              stopFn?.();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mic Circle */}
        <div className="flex flex-col items-center py-2">
          <div className="relative flex items-center justify-center">
            {isListening && (
              <span className="mic-ring absolute w-20 h-20 rounded-full bg-emerald-400/50" />
            )}
            <button
              onClick={toggleMic}
              className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center text-white shadow-lg transition active:scale-95 ${
                isListening ? 'bg-red-600' : 'bg-gradient-to-br from-[#123526] to-[#10B981]'
              }`}
            >
              {isListening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
            </button>
          </div>
          <span className="text-xs font-bold text-slate-600 mt-2">
            {isListening
              ? lang === 'ta'
                ? 'கேட்கிறது... பேசுங்கள்!'
                : 'Listening... speak now!'
              : lang === 'ta'
              ? 'மைக் அழுத்தி கேளுங்கள்'
              : 'Tap mic & ask anything'}
          </span>
        </div>

        {/* Text command input */}
        <div className="flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && runCommand(text)}
            placeholder='e.g. "80 crate thakkali, 12 hrs delay"'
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

        {/* Quick tap examples */}
        <div className="flex flex-wrap gap-1.5">
          {QUICK_CMDS.map((q) => (
            <button
              key={q}
              onClick={() => {
                setText(q);
                runCommand(q);
              }}
              className="text-[11px] font-bold bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-900 px-2.5 py-1.5 rounded-full transition"
            >
              “{q}”
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
