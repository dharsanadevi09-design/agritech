import React, { useState } from 'react';
import {
  Mic,
  MicOff,
  MapPin,
  CheckCircle2,
  Globe,
  Volume2,
  Sparkles,
  ArrowRight,
  Edit3,
} from 'lucide-react';
import { CropId, FarmerProfile, Language } from '../types';
import { CROP_LIST, DISTRICTS, findNearestDistrict, getDistrictById } from '../data/agriData';
import { detectDistrictFuzzy, parseOnboardingText } from '../engine/voiceParser';
import { speakText, startVoiceCapture } from '../services/speech';
import { UI_TEXT } from '../i18n';
import { AnimatedBackground } from './AnimatedBackground';
import { VoiceHeroIllustration } from './AgriIllustrations';

interface OnboardingScreenProps {
  lang: Language;
  onToggleLang: () => void;
  onComplete: (profile: FarmerProfile) => void;
}

const DEMO_PHRASES = {
  en: [
    'My name is Murugan, Dindigul, phone 9876543210, 2 acres tomato',
    'En peyar Lakshmi, Oddanchatram, 9443211223, vengayam',
    'I am Karthik, Madurai, 9789012345, banana',
  ],
  ta: [
    'En peyar Murugan, Dindigul, 9876543210, thakkali',
    'En peyar Lakshmi, Oddanchatram, 9443211223, vengayam',
    'என் பெயர் கார்த்திக், மதுரை, 9789012345, வாழைப்பழம்',
  ],
};

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  lang,
  onToggleLang,
  onComplete,
}) => {
  const t = UI_TEXT[lang];
  const [rawInput, setRawInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [stopFn, setStopFn] = useState<(() => void) | null>(null);
  const [voiceError, setVoiceError] = useState('');
  const [locating, setLocating] = useState(false);
  const [districtListening, setDistrictListening] = useState(false);
  const [voiceUsed, setVoiceUsed] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [districtId, setDistrictId] = useState('dindigul');
  const [mainCrop, setMainCrop] = useState<CropId>('tomato');
  const [farmAcres, setFarmAcres] = useState(2);
  const [formError, setFormError] = useState('');

  const applyParsedText = (text: string, fromVoice: boolean) => {
    const parsed = parseOnboardingText(text);
    if (parsed.name) {
      setName(parsed.name);
      setFormError('');
    }
    if (parsed.phone) setPhone(parsed.phone);
    if (parsed.districtId) setDistrictId(parsed.districtId);
    if (parsed.mainCrop) setMainCrop(parsed.mainCrop);
    if (parsed.farmAcres) setFarmAcres(parsed.farmAcres);
    if (fromVoice) setVoiceUsed(true);
  };

  const handleVoiceToggle = () => {
    setVoiceError('');
    if (isListening) {
      stopFn?.();
      setIsListening(false);
      return;
    }

    setIsListening(true);
    const stop = startVoiceCapture(
      lang,
      (transcript) => {
        setRawInput(transcript);
        applyParsedText(transcript, true);
      },
      () => {
        setIsListening(false);
        setStopFn(null);
      },
      (msg) => {
        setVoiceError(msg);
      }
    );
    setStopFn(() => stop);
  };

  const handleSpeakPrompt = () => {
    const prompt =
      lang === 'ta'
        ? 'வணக்கம்! உங்கள் பெயர், ஊர், போன் நம்பர் மற்றும் முக்கிய பயிர் சொல்லுங்கள்.'
        : 'Welcome to AgriSense AI! Please tell us your name, village, phone number, and main crop.';
    speakText(prompt, lang);
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setVoiceError('GPS not supported — pick your district below.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nearest = findNearestDistrict(pos.coords.latitude, pos.coords.longitude);
        setDistrictId(nearest.id);
        setLocating(false);
      },
      () => {
        setVoiceError('Location access skipped — pick district manually.');
        setLocating(false);
      },
      { timeout: 5000 }
    );
  };

  const handleDistrictMic = () => {
    if (districtListening) return;
    setVoiceError('');
    setDistrictListening(true);
    startVoiceCapture(
      lang,
      (transcript) => {
        const found = detectDistrictFuzzy(transcript);
        if (found) {
          setDistrictId(found);
          setVoiceUsed(true);
        }
      },
      () => setDistrictListening(false),
      (msg) => setVoiceError(msg)
    );
  };

  const handleConfirm = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setShowEdit(true);
      setFormError(
        lang === 'ta'
          ? 'தயவுசெய்து உங்கள் பெயரை சொல்லுங்கள் அல்லது டைப் செய்யுங்கள்!'
          : 'Please enter or speak your name before starting!'
      );
      return;
    }
    setFormError('');
    const finalDistrict = getDistrictById(districtId);
    const profile: FarmerProfile = {
      id: `farmer-${Date.now()}`,
      name: trimmedName,
      phone: phone.trim() || 'Not provided',
      districtId: finalDistrict.id,
      village: finalDistrict.name,
      mainCrop,
      farmAcres,
      createdAt: new Date().toISOString(),
      voiceCreated: voiceUsed,
    };
    const greet =
      lang === 'ta'
        ? `வணக்கம் ${profile.name}! உங்கள் கணக்கு தயார்.`
        : `Welcome ${profile.name}! Your AgriSense account is ready.`;
    speakText(greet, lang);
    onComplete(profile);
  };

  const currentDistrict = getDistrictById(districtId);
  const hasParsedPreview = Boolean(name || phone || rawInput.trim().length > 3);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#123526] via-[#1B4D37] to-[#E6F2EA] flex flex-col items-center px-4 py-5 relative overflow-x-hidden">
      <AnimatedBackground variant="hero" />
      <div className="w-full max-w-[440px] flex flex-col gap-4 relative z-10 screen-enter">
        {/* Top bar */}
        <div className="flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <img
              src="/app-icon-192.png"
              alt="AgriSense AI Logo"
              className="w-11 h-11 rounded-2xl bg-white p-0.5 object-contain shadow-lg"
            />
            <div>
              <h1 className="text-lg font-extrabold tracking-tight leading-none">
                {t.appName}
              </h1>
              <p className="text-[11px] text-emerald-200/90 mt-0.5 font-medium">
                {t.tagline}
              </p>
            </div>
          </div>

          <button
            onClick={onToggleLang}
            className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold px-3 py-1.5 rounded-full transition"
          >
            <Globe className="w-3.5 h-3.5" />
            {lang === 'en' ? 'தமிழ்' : 'English'}
          </button>
        </div>

        {/* Main Onboarding Card */}
        <div className="bg-white/95 backdrop-blur rounded-3xl shadow-2xl border border-emerald-900/10 p-5 flex flex-col gap-4">
          {/* Friendly Visual Story Banner */}
          <div className="gentle-bob">
            <VoiceHeroIllustration className="w-full h-[84px]" />
          </div>
          <div className="text-center -mt-1">
            <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5" />
              {lang === 'ta' ? '3 வினாடி எளிய கணக்கு' : '3-Sec Zero-Password Signup'}
            </span>
            <h2 className="text-xl font-extrabold text-slate-900 mt-2.5 leading-snug">
              {t.voiceCreateTitle}
            </h2>
            <p className="text-xs text-slate-500 mt-1">{t.voiceCreateSub}</p>
          </div>

          {/* Big Glowing Voice Mic */}
          <div className="flex flex-col items-center gap-2 py-2">
            <div className="relative flex items-center justify-center">
              {isListening && (
                <>
                  <span className="mic-ring absolute w-24 h-24 rounded-full bg-emerald-400/50" />
                  <span
                    className="mic-ring absolute w-24 h-24 rounded-full bg-emerald-500/35"
                    style={{ animationDelay: '0.5s' }}
                  />
                </>
              )}
              <button
                type="button"
                onClick={handleVoiceToggle}
                className={`relative z-10 w-24 h-24 rounded-full flex flex-col items-center justify-center shadow-xl transition active:scale-95 ${
                  isListening
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-gradient-to-br from-[#1B5E3F] to-[#10B981] hover:brightness-110 text-white'
                }`}
              >
                {isListening ? (
                  <MicOff className="w-9 h-9" />
                ) : (
                  <Mic className="w-9 h-9" />
                )}
              </button>
            </div>

            <div className="flex items-center gap-2 mt-1">
              <span
                className={`text-xs font-bold ${
                  isListening ? 'text-red-600' : 'text-emerald-800'
                }`}
              >
                {isListening ? t.listening : t.tapToSpeak}
              </span>
              <button
                type="button"
                onClick={handleSpeakPrompt}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-full transition"
              >
                <Volume2 className="w-3.5 h-3.5" />
                {lang === 'ta' ? 'கேள்' : 'Hear Prompt'}
              </button>
            </div>

            {voiceError && (
              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5 text-center font-medium">
                {voiceError}
              </p>
            )}
          </div>

          {/* Text fallback input */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
              {t.orType}
            </label>
            <textarea
              rows={2}
              value={rawInput}
              onChange={(e) => {
                setRawInput(e.target.value);
                applyParsedText(e.target.value, false);
              }}
              placeholder={
                lang === 'ta'
                  ? 'எ.கா: En peyar Murugan, Dindigul, 9876543210, thakkali'
                  : 'e.g. My name is Murugan, Dindigul, 9876543210, tomato'
              }
              className="w-full rounded-2xl border-2 border-slate-200 focus:border-emerald-600 focus:outline-none px-3.5 py-2.5 text-sm text-slate-900 bg-slate-50 resize-none font-medium"
            />
          </div>

          {/* One-tap Demo Phrases for Judges */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold text-slate-400">
              {lang === 'ta' ? 'உடனே டெஸ்ட் செய்ய தட்டவும்:' : 'Quick demo — tap to auto-fill:'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_PHRASES[lang].map((phrase, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setRawInput(phrase);
                    applyParsedText(phrase, true);
                  }}
                  className="text-left text-[11px] font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl px-2.5 py-1.5 transition"
                >
                  “{phrase}”
                </button>
              ))}
            </div>
          </div>

          {/* Live Parsed Confirmation Chips */}
          <div className="bg-[#F4F9F5] border border-emerald-200/80 rounded-2xl p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-emerald-950 flex items-center gap-1.5">
                <CheckCircle2
                  className={`w-4 h-4 ${
                    hasParsedPreview ? 'text-emerald-600' : 'text-slate-300'
                  }`}
                />
                {lang === 'ta' ? 'உங்கள் விவரங்கள்' : 'Account Preview'}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleLocateMe}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-1 rounded-full"
                >
                  <MapPin className="w-3 h-3" />
                  {locating
                    ? lang === 'ta'
                      ? 'தேடுகிறது...'
                      : 'GPS...'
                    : lang === 'ta'
                    ? 'இடம்'
                    : 'GPS'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowEdit(!showEdit)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-white border border-slate-200 px-2 py-1 rounded-full"
                >
                  <Edit3 className="w-3 h-3" />
                  {showEdit
                    ? lang === 'ta'
                      ? 'சரி'
                      : 'Done'
                    : lang === 'ta'
                    ? 'மாற்று'
                    : 'Edit'}
                </button>
              </div>
            </div>

            {!showEdit ? (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-white rounded-xl px-3 py-2 border border-emerald-100">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">
                    {lang === 'ta' ? 'பெயர்' : 'Name'}
                  </div>
                  <div
                    className={`font-extrabold truncate ${
                      name ? 'text-slate-900' : 'text-amber-600'
                    }`}
                  >
                    {name || (lang === 'ta' ? 'பெயர் உள்ளிடவும்' : 'Enter your name')}
                  </div>
                </div>
                <div className="bg-white rounded-xl px-2.5 py-2 border border-emerald-100 flex items-center justify-between gap-1">
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">
                      {lang === 'ta' ? 'மாவட்டம்' : 'District'}
                    </div>
                    <div className="font-extrabold text-slate-900 truncate">
                      {lang === 'ta' ? currentDistrict.nameTa : currentDistrict.name}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleDistrictMic}
                    title={lang === 'ta' ? 'மாவட்ட பெயரை சொல்லுங்கள்' : 'Speak district name'}
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition ${
                      districtListening
                        ? 'bg-red-600 text-white animate-pulse'
                        : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    }`}
                  >
                    <Mic className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="bg-white rounded-xl px-3 py-2 border border-emerald-100">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">
                    {lang === 'ta' ? 'போன்' : 'Phone'}
                  </div>
                  <div className="font-extrabold text-slate-900 truncate">
                    {phone || (lang === 'ta' ? 'விருப்பப்பட்டால்' : 'Optional')}
                  </div>
                </div>
                <div className="bg-white rounded-xl px-3 py-2 border border-emerald-100">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">
                    {lang === 'ta' ? 'முக்கிய பயிர்' : 'Main Crop'}
                  </div>
                  <div className="font-extrabold text-slate-900 truncate">
                    {CROP_LIST.find((c) => c.id === mainCrop)?.emoji}{' '}
                    {CROP_LIST.find((c) => c.id === mainCrop)?.name[lang]}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (e.target.value.trim()) setFormError('');
                  }}
                  placeholder={lang === 'ta' ? 'உங்கள் பெயர் *' : 'Your Name *'}
                  className="bg-white rounded-xl px-3 py-2 text-xs font-bold border border-emerald-300 focus:border-emerald-600 outline-none"
                />
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit Phone"
                  className="bg-white rounded-xl px-3 py-2 text-xs font-bold border border-slate-200 focus:border-emerald-600 outline-none"
                />
                <select
                  value={districtId}
                  onChange={(e) => setDistrictId(e.target.value)}
                  className="bg-white rounded-xl px-2.5 py-2 text-xs font-bold border border-slate-200 focus:border-emerald-600 outline-none"
                >
                  {DISTRICTS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {lang === 'ta' ? d.nameTa : d.name}
                    </option>
                  ))}
                </select>
                <select
                  value={mainCrop}
                  onChange={(e) => setMainCrop(e.target.value as CropId)}
                  className="bg-white rounded-xl px-2.5 py-2 text-xs font-bold border border-slate-200 focus:border-emerald-600 outline-none"
                >
                  {CROP_LIST.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.emoji} {c.name[lang]}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {formError && (
            <p className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-center">
              {formError}
            </p>
          )}

          <button
            type="button"
            onClick={handleConfirm}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#123526] to-[#2D6A4F] hover:brightness-110 active:scale-[0.99] text-white font-extrabold text-base shadow-lg flex items-center justify-center gap-2 transition"
          >
            <span>{t.confirmStart}</span>
            <ArrowRight className="w-5 h-5" />
          </button>

          <p className="text-[10.5px] text-center text-slate-400 font-medium">
            {lang === 'ta'
              ? 'குரல் + உரை இந்த சாதனத்தில் பாதுகாப்பாக சேமிக்கப்படும் • ₹0 இலவசம்'
              : 'Voice + Text saved securely on this device • SMS OTP ready • ₹0 cost'}
          </p>
        </div>
      </div>
    </div>
  );
};
