import { Language } from '../types';

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

export function isSpeechRecognitionSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
}

function isMicContextSecure(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return window.isSecureContext || host === 'localhost' || host === '127.0.0.1';
}

export function startVoiceCapture(
  lang: Language,
  onTranscript: (text: string) => void,
  onEnd: () => void,
  onError: (msg: string) => void
): () => void {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    onError(
      lang === 'ta'
        ? 'இந்த பிரவுசரில் மைக் ஆதரவு இல்லை — Chrome அல்லது Edge பயன்படுத்தவும்.'
        : 'Voice mic is not supported in this browser — open in Chrome or Edge.'
    );
    onEnd();
    return () => {};
  }

  if (!isMicContextSecure()) {
    onError(
      lang === 'ta'
        ? `பாதுகாப்பற்ற HTTP (${window.location.hostname}) இணைப்பில் மைக் வேலை செய்யாது! HTTPS லிங்கில் திறக்கவும்.`
        : `Mic is blocked on plain HTTP (${window.location.hostname}). Use http://localhost or an HTTPS Vercel link.`
    );
    onEnd();
    return () => {};
  }

  let cancelled = false;
  let ended = false;
  let gotResult = false;
  let hadFatalError = false;
  let recognition: SpeechRecognitionInstance | null = null;
  let silenceTimer: ReturnType<typeof setTimeout> | null = null;
  let maxListenTimer: ReturnType<typeof setTimeout> | null = null;

  const clearTimers = () => {
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    if (maxListenTimer) {
      clearTimeout(maxListenTimer);
      maxListenTimer = null;
    }
  };

  const finish = () => {
    if (ended) return;
    ended = true;
    clearTimers();
    if (!cancelled && !gotResult && !hadFatalError) {
      onError(
        lang === 'ta'
          ? 'குரல் கேட்கவில்லை — மைக் அழுத்தி மீண்டும் பேசவும்.'
          : 'No speech detected — tap the mic and speak clearly.'
      );
    }
    onEnd();
  };

  const beginRecognition = () => {
    if (cancelled || ended) return;
    try {
      recognition = new SR();
    } catch {
      hadFatalError = true;
      onError(
        lang === 'ta'
          ? 'மைக் தொடங்க முடியவில்லை — Chrome/Edge பயன்படுத்தவும்.'
          : 'Could not start mic — try Chrome or Edge.'
      );
      finish();
      return;
    }

    recognition.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = true;
    if ('maxAlternatives' in recognition) recognition.maxAlternatives = 3;

    recognition.onresult = (event) => {
      if (cancelled) return;
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript;
      }
      const trimmed = combined.trim();
      if (trimmed) {
        gotResult = true;
        onTranscript(trimmed);
      }
      // Auto-stop smoothly after 1.3s pause so farmer doesn't have to tap Stop
      if (silenceTimer) clearTimeout(silenceTimer);
      silenceTimer = setTimeout(() => {
        try {
          recognition?.stop();
        } catch {
          // ignore
        }
      }, 1300);
    };

    recognition.onerror = (event) => {
      if (cancelled) return;
      if (event.error === 'aborted') return;
      if (event.error === 'no-speech') {
        hadFatalError = true;
        onError(
          lang === 'ta'
            ? 'குரல் கேட்கவில்லை — மீண்டும் பேசவும்.'
            : 'No speech detected — tap mic and speak again.'
        );
        return;
      }
      hadFatalError = true;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        onError(
          lang === 'ta'
            ? 'மைக் அனுமதி தடுக்கப்பட்டுள்ளது! Address bar ஐகானில் Microphone → Allow கொடுத்து reload செய்யவும்.'
            : 'Mic permission blocked. Click lock/tune icon left of URL bar → Microphone → Allow → reload.'
        );
      } else if (event.error === 'audio-capture') {
        onError(
          lang === 'ta'
            ? 'மைக்ரோஃபோன் கிடைக்கவில்லை — ஹெட்செட் அல்லது மைக் இணைக்கவும்.'
            : 'No microphone found on this device — connect a mic/headset or type your question.'
        );
      } else if (event.error === 'network') {
        onError(
          lang === 'ta'
            ? 'இணைய இணைப்பு பிரச்சினை — குரல் அடையாளம் வேலை செய்யவில்லை.'
            : 'Speech service network error — check internet or type instead.'
        );
      } else {
        onError(
          lang === 'ta'
            ? 'குரல் தெளிவாக கேட்கவில்லை — மீண்டும் பேசவும்.'
            : 'Could not hear clearly — try speaking again or type below.'
        );
      }
    };

    recognition.onend = () => {
      finish();
    };

    // Safety guard so UI never hangs forever in "Listening..."
    maxListenTimer = setTimeout(() => {
      try {
        recognition?.stop();
      } catch {
        // ignore
      }
      setTimeout(finish, 400);
    }, 10000);

    try {
      recognition.start();
    } catch {
      hadFatalError = true;
      onError(
        lang === 'ta'
          ? 'மைக் வேறொரு செயல்பாட்டில் உள்ளது — ஒரு நொடி கழித்து தட்டவும்.'
          : 'Mic busy — wait a moment and tap again.'
      );
      finish();
    }
  };

  // Start SpeechRecognition directly to preserve user gesture token and avoid
  // double-locking the microphone device with getUserMedia on Chrome/Android.
  stopSpeaking();
  beginRecognition();

  return () => {
    cancelled = true;
    clearTimers();
    try {
      recognition?.stop();
    } catch {
      // ignore
    }
  };
}

// Hold active utterance at module scope so Chrome GC never cuts speech mid-sentence
let activeUtterance: SpeechSynthesisUtterance | null = null;
let speechSeq = 0;

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  // Warm up browser voice list early so the first question speaks immediately
  try {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      window.speechSynthesis.getVoices();
    });
  } catch {
    // ignore
  }
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function unlockSpeech(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.resume();
  } catch {
    // ignore
  }
}

function pickBestVoice(lang: Language): SpeechSynthesisVoice | undefined {
  if (!isSpeechSynthesisSupported()) return undefined;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return undefined;

  if (lang === 'ta') {
    return (
      voices.find((v) => v.lang.toLowerCase() === 'ta-in') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('ta')) ||
      voices.find((v) => /tamil|pallavi|valluvar/i.test(v.name)) ||
      undefined
    );
  }

  return (
    voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en-in')) ||
    voices.find((v) => /heera|neerja|prabhat|india/i.test(v.name)) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
    voices[0]
  );
}

export function hasTamilVoice(): boolean {
  if (!isSpeechSynthesisSupported()) return false;
  const voices = window.speechSynthesis.getVoices();
  return voices.some(
    (v) => v.lang.toLowerCase().startsWith('ta') || /tamil|pallavi|valluvar/i.test(v.name)
  );
}

export function speakText(text: string, lang: Language, onEnd?: () => void): void {
  const clean = text.trim();
  if (!isSpeechSynthesisSupported() || !clean) {
    onEnd?.();
    return;
  }

  const mySeq = ++speechSeq;
  let finished = false;
  let startTimer: ReturnType<typeof setTimeout> | null = null;
  let maxTimer: ReturnType<typeof setTimeout> | null = null;

  const clearTimers = () => {
    if (startTimer) {
      clearTimeout(startTimer);
      startTimer = null;
    }
    if (maxTimer) {
      clearTimeout(maxTimer);
      maxTimer = null;
    }
  };

  const done = (notify = true) => {
    if (finished) return;
    finished = true;
    clearTimers();
    if (mySeq === speechSeq) {
      activeUtterance = null;
      if (notify) onEnd?.();
    }
  };

  const runSpeak = () => {
    if (finished || mySeq !== speechSeq) return;
    try {
      window.speechSynthesis.resume();
      const utter = new SpeechSynthesisUtterance(clean);
      const best = pickBestVoice(lang);
      if (best) {
        utter.voice = best;
        utter.lang = best.lang;
      } else {
        utter.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
      }
      utter.volume = 1;
      utter.rate = lang === 'ta' ? 0.92 : 0.98;
      utter.pitch = 1.0;

      utter.onstart = () => {
        if (startTimer) {
          clearTimeout(startTimer);
          startTimer = null;
        }
      };
      utter.onend = () => done(true);
      utter.onerror = () => done(mySeq === speechSeq);

      activeUtterance = utter;

      // Allow first-time Windows/Android voice init up to 3.5s before falling through
      startTimer = setTimeout(() => {
        if (!window.speechSynthesis.speaking) {
          done(true);
        }
      }, 3500);
      const estMs = Math.min(12000, Math.max(3000, clean.length * 105));
      maxTimer = setTimeout(() => done(true), estMs);

      window.speechSynthesis.speak(utter);
    } catch {
      done(true);
    }
  };

  try {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
      setTimeout(runSpeak, 80);
    } else {
      runSpeak();
    }
  } catch {
    done(true);
  }
}

export function stopSpeaking(): void {
  speechSeq += 1;
  activeUtterance = null;
  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}
