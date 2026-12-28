import { Language } from '../types';

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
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

/**
 * Checks whether the current page origin allows microphone access.
 * Browsers allow mic ONLY on HTTPS or localhost / 127.0.0.1.
 */
function isMicContextSecure(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return (
    window.isSecureContext ||
    host === 'localhost' ||
    host === '127.0.0.1'
  );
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
        ? 'இந்த பிரவுசரில் மைக் ஆதரவு இல்லை — Chrome அல்லது Edge பயன்படுத்தவும் அல்லது கீழே டைப் செய்யவும்.'
        : 'Voice mic is not supported in this browser — open in Chrome/Edge or type below.'
    );
    onEnd();
    return () => {};
  }

  if (!isMicContextSecure()) {
    onError(
      lang === 'ta'
        ? `பாதுகாப்பற்ற HTTP (${window.location.hostname}) இணைப்பில் மைக் வேலை செய்யாது! Laptop-ல் http://localhost:5173 அல்லது HTTPS லிங்கில் திறக்கவும்.`
        : `Mic is blocked on plain HTTP (${window.location.hostname}). Open on http://localhost:5173 (laptop) or an HTTPS link (phone) — or tap/type below.`
    );
    onEnd();
    return () => {};
  }

  let cancelled = false;
  let recognition: SpeechRecognitionInstance | null = null;

  const beginRecognition = () => {
    if (cancelled) return;
    recognition = new SR();
    recognition.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript;
      }
      onTranscript(combined.trim());
    };

    recognition.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') return;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        onError(
          lang === 'ta'
            ? 'மைக் அனுமதி தடுக்கப்பட்டுள்ளது! Address bar இடதுபுற 🔒 / settings ஐகானை தட்டி Microphone → Allow கொடுத்து, Windows Privacy-ல் Microphone ON செய்யவும்.'
            : 'Mic permission is blocked. Click the lock/tune icon left of the URL bar → Microphone → Allow, and ensure Windows Privacy → Microphone is ON.'
        );
      } else if (event.error === 'audio-capture') {
        onError(
          lang === 'ta'
            ? 'மைக்ரோஃபோன் கிடைக்கவில்லை — ஹெட்செட் அல்லது மைக் இணைக்கப்பட்டுள்ளதா என பார்க்கவும்.'
            : 'No microphone detected — check your headset/mic device and try again.'
        );
      } else {
        onError(
          lang === 'ta'
            ? 'குரல் தெளிவாக கேட்கவில்லை — மீண்டும் பேசவும் அல்லது டைப் செய்யவும்.'
            : 'Could not hear clearly — try speaking again or type below.'
        );
      }
    };

    recognition.onend = () => {
      onEnd();
    };

    try {
      recognition.start();
    } catch {
      onError('Mic busy — wait a moment and tap again.');
      onEnd();
    }
  };

  // Explicitly request mic permission first so Chrome/Edge shows the Allow prompt cleanly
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
              ? 'மைக் அனுமதி தடுக்கப்பட்டுள்ளது! Address bar இடதுபுற ஐகானில் Microphone → Allow கொடுத்து page-ஐ reload செய்யவும். Windows Privacy → Microphone ON ஆக உள்ளதா என பார்க்கவும்.'
              : 'Microphone blocked! Click the tune/lock icon left of the address bar → Microphone → Allow → reload page. Also check Windows Settings → Privacy → Microphone is ON.'
          );
        } else if (err?.name === 'NotFoundError') {
          onError('No microphone device found on this system — please plug in a mic or type below.');
        } else {
          // Fallback to trying SpeechRecognition directly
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
    try {
      recognition?.stop();
    } catch {
      // ignore
    }
  };
}

export function speakText(text: string, lang: Language, onEnd?: () => void): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
    utter.rate = lang === 'ta' ? 0.94 : 1.0;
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
