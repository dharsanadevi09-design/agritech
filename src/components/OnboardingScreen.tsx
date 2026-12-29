import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  MapPin,
  Phone,
  User,
  Globe,
  ArrowRight,
  CheckCircle2,
  Volume2,
} from 'lucide-react';
import { FarmerProfile, Language } from '../types';
import { DISTRICTS, findNearestDistrict, getDistrictById } from '../data/agriData';
import { detectDistrictFuzzy } from '../engine/voiceParser';
import { speakText, startVoiceCapture, stopSpeaking, unlockSpeech } from '../services/speech';
import { AnimatedBackground } from './AnimatedBackground';

interface OnboardingScreenProps {
  lang: Language;
  onToggleLang: () => void;
  onComplete: (profile: FarmerProfile) => void;
}

type StepKey = 'name' | 'district' | 'phone' | 'done';

const STEP_PROMPTS: Record<Exclude<StepKey, 'done'>, { en: string; ta: string }> = {
  name: { en: 'What is your name?', ta: 'உங்கள் பெயர் என்ன?' },
  district: { en: 'Which district?', ta: 'எந்த மாவட்டம்?' },
  phone: { en: 'Your mobile number?', ta: 'உங்கள் மொபைல் எண்?' },
};

function cleanNameFromSpeech(raw: string): string {
  return raw
    .replace(/^(my name is|i am|en peyar|naan|name is|peyar)\s+/i, '')
    .replace(/[.,!?]/g, '')
    .trim();
}

function extractPhoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  lang,
  onToggleLang,
  onComplete,
}) => {
  const [name, setName] = useState('');
  const [districtId, setDistrictId] = useState('dindigul');
  const [phone, setPhone] = useState('');
  const [voiceStep, setVoiceStep] = useState<StepKey | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionRef = useRef(0);
  const [voiceUsed, setVoiceUsed] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      sessionRef.current += 1;
      if (timerRef.current) clearTimeout(timerRef.current);
      stopRef.current?.();
      stopRef.current = null;
      stopSpeaking();
    };
  }, []);

  const listenForStep = (step: Exclude<StepKey, 'done'>, skipTts = false, prefixText = '') => {
    sessionRef.current += 1;
    const mySession = sessionRef.current;
    if (timerRef.current) clearTimeout(timerRef.current);
    stopRef.current?.();
    stopRef.current = null;
    stopSpeaking();
    setError('');
    setVoiceStep(step);

    const startMic = () => {
      if (mySession !== sessionRef.current) return;
      setIsSpeaking(false);
      setIsListening(true);
      let captured = '';
      stopRef.current = startVoiceCapture(
        lang,
        (transcript) => {
          if (mySession !== sessionRef.current) return;
          captured = transcript;
        },
        () => {
          if (mySession !== sessionRef.current) return;
          setIsListening(false);
          stopRef.current = null;
          if (!captured.trim()) return;

          setVoiceUsed(true);
          if (step === 'name') {
            const clean = cleanNameFromSpeech(captured);
            if (clean) {
              setName(clean);
              const ack = lang === 'ta' ? `வணக்கம் ${clean}.` : `Hello ${clean}.`;
              timerRef.current = setTimeout(() => {
                if (mySession === sessionRef.current) listenForStep('district', false, ack);
              }, 220);
            }
          } else if (step === 'district') {
            const found = detectDistrictFuzzy(captured);
            let ack = '';
            if (found) {
              setDistrictId(found);
              const d = getDistrictById(found);
              ack = lang === 'ta' ? `${d.nameTa}.` : `${d.name}.`;
            }
            timerRef.current = setTimeout(() => {
              if (mySession === sessionRef.current) listenForStep('phone', false, ack);
            }, 220);
          } else if (step === 'phone') {
            const digits = extractPhoneDigits(captured);
            if (digits) setPhone(digits);
            setVoiceStep('done');
            speakText(
              lang === 'ta'
                ? 'அருமை! சரிபார்த்து தொடங்கு அழுத்துங்கள்.'
                : 'Got it! Tap Start to enter.',
              lang
            );
          }
        },
        (msg) => {
          if (mySession !== sessionRef.current) return;
          setError(msg);
        }
      );
    };

    if (skipTts) {
      startMic();
    } else {
      setIsSpeaking(true);
      const spokenLine = prefixText
        ? `${prefixText} ${STEP_PROMPTS[step][lang]}`
        : STEP_PROMPTS[step][lang];
      speakText(spokenLine, lang, () => {
        if (mySession !== sessionRef.current) return;
        setIsSpeaking(false);
        timerRef.current = setTimeout(startMic, 200);
      });
    }
  };

  const handleVoiceToggle = () => {
    unlockSpeech();
    if (isListening || isSpeaking || voiceStep) {
      // If currently speaking the question, tapping mic skips TTS and listens immediately
      if (isSpeaking && voiceStep && voiceStep !== 'done') {
        listenForStep(voiceStep, true);
        return;
      }
      sessionRef.current += 1;
      if (timerRef.current) clearTimeout(timerRef.current);
      stopRef.current?.();
      stopRef.current = null;
      stopSpeaking();
      setIsSpeaking(false);
      setIsListening(false);
      setVoiceStep(null);
      return;
    }
    const target: Exclude<StepKey, 'done'> = !name.trim()
      ? 'name'
      : !phone.trim()
      ? 'phone'
      : 'district';
    // Always SPEAK the first question aloud first, then open the mic!
    listenForStep(target, false);
  };

  const handleGps = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nearest = findNearestDistrict(pos.coords.latitude, pos.coords.longitude);
        setDistrictId(nearest.id);
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 5000 }
    );
  };

  const handleStart = () => {
    const cleanName = name.trim();
    if (!cleanName) {
      setError(lang === 'ta' ? 'பெயர் உள்ளிடவும்' : 'Enter your name');
      return;
    }
    const cleanPhone = extractPhoneDigits(phone);
    if (cleanPhone.length < 10) {
      setError(lang === 'ta' ? '10 இலக்க எண் தேவை' : 'Enter 10-digit mobile');
      return;
    }
    const dist = getDistrictById(districtId);
    const profile: FarmerProfile = {
      id: `farmer-${Date.now()}`,
      name: cleanName,
      phone: cleanPhone,
      districtId: dist.id,
      village: dist.name,
      mainCrop: 'tomato',
      farmAcres: 2,
      createdAt: new Date().toISOString(),
      voiceCreated: voiceUsed,
    };
    onComplete(profile);
  };

  const activePrompt =
    voiceStep && voiceStep !== 'done' ? STEP_PROMPTS[voiceStep][lang] : null;

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-[#0E3524] via-[#1B5C3F] to-[#B7E4C7] flex flex-col items-center justify-center px-4 py-6 relative overflow-hidden">
      <AnimatedBackground variant="hero" />

      <div className="w-full max-w-[400px] flex flex-col gap-4 relative z-10 screen-enter">
        {/* Top Bar */}
        <div className="flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <img
              src="/app-icon-192.png"
              alt="AgriSense AI"
              className="w-10 h-10 rounded-2xl bg-white/95 p-0.5 object-contain shadow-lg"
            />
            <div>
              <h1 className="text-lg font-black leading-none tracking-tight">AgriSense AI</h1>
              <p className="text-[11px] text-emerald-100 font-semibold mt-0.5">
                {lang === 'ta' ? 'விவசாயி எளிய பதிவு' : 'Smart Sell & Risk Guide'}
              </p>
            </div>
          </div>
          <button
            onClick={onToggleLang}
            className="flex items-center gap-1 bg-white/20 backdrop-blur-md border border-white/35 text-white text-xs font-extrabold px-3 py-1.5 rounded-full"
          >
            <Globe className="w-3.5 h-3.5" />
            {lang === 'en' ? 'தமிழ்' : 'EN'}
          </button>
        </div>

        {/* Frosted Glass 3-Field Form */}
        <div className="glass-card rounded-3xl p-5 flex flex-col gap-4">
          {/* AI Step-by-Step Voice Mic */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative flex items-center justify-center">
              {isListening && (
                <span className="mic-ring absolute w-20 h-20 rounded-full bg-emerald-400/60" />
              )}
              <button
                type="button"
                onClick={handleVoiceToggle}
                className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center shadow-xl border-4 border-white/80 transition active:scale-95 ${
                  isListening
                    ? 'bg-red-600 text-white'
                    : 'bg-gradient-to-br from-[#123526] to-[#10B981] text-white'
                }`}
              >
                {isListening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
              </button>
            </div>

            {activePrompt ? (
              <div className="inline-flex items-center gap-1.5 bg-emerald-600 text-white text-xs font-extrabold px-3 py-1 rounded-full shadow">
                <Volume2 className={`w-3.5 h-3.5 ${isSpeaking ? 'animate-pulse' : ''}`} />
                <span>
                  {activePrompt}
                  {isSpeaking
                    ? lang === 'ta'
                      ? ' • கேட்கிறது'
                      : ' • Asking...'
                    : isListening
                    ? lang === 'ta'
                      ? ' • பேசவும்'
                      : ' • Listening...'
                    : ''}
                </span>
              </div>
            ) : (
              <span className="text-xs font-extrabold text-emerald-950">
                {lang === 'ta' ? 'மைக் அழுத்தி சொல்லுங்கள்' : 'Tap Mic • AI Asks 3 Questions'}
              </span>
            )}
          </div>

          {/* 3 Simple Fields ONLY: Name • District • Mobile */}
          <div className="flex flex-col gap-3">
            {/* 1. Name */}
            <label
              className={`flex items-center gap-2.5 bg-white/75 rounded-2xl px-3.5 py-2.5 border transition ${
                voiceStep === 'name'
                  ? 'border-emerald-500 ring-2 ring-emerald-300/60'
                  : 'border-white/80'
              }`}
            >
              <User className="w-5 h-5 text-emerald-800 shrink-0" />
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                placeholder={lang === 'ta' ? 'பெயர்' : 'Name'}
                className="w-full bg-transparent outline-none text-sm font-bold text-slate-900 placeholder:text-slate-400"
              />
              {name.trim() && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
            </label>

            {/* 2. District */}
            <div
              className={`flex items-center gap-2 bg-white/75 rounded-2xl px-3.5 py-2.5 border transition ${
                voiceStep === 'district'
                  ? 'border-emerald-500 ring-2 ring-emerald-300/60'
                  : 'border-white/80'
              }`}
            >
              <MapPin className="w-5 h-5 text-amber-600 shrink-0" />
              <select
                value={districtId}
                onChange={(e) => setDistrictId(e.target.value)}
                className="w-full bg-transparent outline-none text-sm font-bold text-slate-900"
              >
                {DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {lang === 'ta' ? d.nameTa : d.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleGps}
                className="text-[10px] font-extrabold bg-emerald-100 text-emerald-800 px-2 py-1 rounded-full shrink-0"
              >
                {locating ? '...' : 'GPS'}
              </button>
            </div>

            {/* 3. Mobile */}
            <label
              className={`flex items-center gap-2.5 bg-white/75 rounded-2xl px-3.5 py-2.5 border transition ${
                voiceStep === 'phone'
                  ? 'border-emerald-500 ring-2 ring-emerald-300/60'
                  : 'border-white/80'
              }`}
            >
              <Phone className="w-5 h-5 text-sky-700 shrink-0" />
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => {
                  setPhone(extractPhoneDigits(e.target.value));
                  setError('');
                }}
                placeholder={lang === 'ta' ? 'மொபைல் எண் (10)' : 'Mobile Number (10 digits)'}
                className="w-full bg-transparent outline-none text-sm font-bold text-slate-900 placeholder:text-slate-400"
              />
              {phone.length === 10 && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
            </label>
          </div>

          {error && (
            <div className="text-center text-xs font-extrabold text-red-700 bg-red-50/85 border border-red-200 rounded-xl py-1.5 px-3">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleStart}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#123526] to-[#059669] hover:brightness-110 text-white text-sm font-black shadow-lg flex items-center justify-center gap-2 transition active:scale-[0.98]"
          >
            <span>{lang === 'ta' ? 'தொடங்கு' : 'Start'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
