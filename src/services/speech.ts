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
  let recognition: SpeechRecognitionInstance | null = null;
  let silenceTimer: ReturnType<typeof setTimeout> | null = null;

  const clearSilence = () => {
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
  };

  const beginRecognition = () => {
    if (cancelled) return;
    recognition = new SR();
    recognition.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = true;
    if ('maxAlternatives' in recognition) recognition.maxAlternatives = 3;

    recognition.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript;
      }
      onTranscript(combined.trim());
      // Auto-stop smoothly after 1.3s pause so farmer doesn't have to tap Stop
      clearSilence();
      silenceTimer = setTimeout(() => {
        try {
          recognition?.stop();
        } catch {
          // ignore
        }
      }, 1300);
    };

    recognition.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') return;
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
            : 'No microphone found on this device — connect a mic/headset or use the quick voice buttons.'
        );
      } else {
        onError(
          lang === 'ta'
            ? 'குரல் தெளிவாக கேட்கவில்லை — மீண்டும் பேசவும்.'
            : 'Could not hear clearly — try speaking again or tap a quick command.'
        );
      }
    };

    recognition.onend = () => {
      clearSilence();
      onEnd();
    };

    try {
      recognition.start();
    } catch {
      onError('Mic busy — wait a moment and tap again.');
      onEnd();
    }
  };

  if (navigator.mediaDevices?.getUserMedia) {
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        stream.getTracks().forEach((track) => track.stop());
        beginRecognition();
      })
      .catch((err: { name?: string }) => {
        if (cancelled) return;
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
          onError(
            lang === 'ta'
              ? 'மைக் அனுமதி தடுக்கப்பட்டுள்ளது! Address bar → Microphone → Allow கொடுத்து reload செய்யவும்.'
              : 'Microphone blocked! Address bar → Microphone → Allow → reload page.'
          );
        } else if (err?.name === 'NotFoundError') {
          onError(
            lang === 'ta'
              ? 'இந்த PC-ல் மைக்ரோஃபோன் இல்லை — ஹெட்செட் இணைக்கவும் அல்லது கீழே டெமோ பட்டன் தட்டவும்.'
              : 'No microphone device found on this PC — plug in a mic/headset or tap a demo button below.'
          );
        } else {
          beginRecognition();
          return;
        }
        onEnd();
      });
  } else {
    beginRecognition();
  }

  return () => {
    cancelled = true;
    clearSilence();
    try {
      recognition?.stop();
    } catch {
      // ignore
    }
  };
}

function pickBestVoice(lang: Language): SpeechSynthesisVoice | undefined {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
  const voices = window.speechSynthesis.getVoices();
  const targetPrefix = lang === 'ta' ? 'ta' : 'en-IN';
  return (
    voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix.toLowerCase())) ||
    voices.find((v) => lang === 'en' && v.lang.toLowerCase().startsWith('en')) ||
    undefined
  );
}

export function speakText(text: string, lang: Language, onEnd?: () => void): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const best = pickBestVoice(lang);
    if (best) utter.voice = best;
    utter.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
    utter.rate = lang === 'ta' ? 0.94 : 1.02;
    utter.pitch = 1.0;
    utter.onend = () => onEnd?.();
    utter.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utter);
  } catch {
    onEnd?.();
  }
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
