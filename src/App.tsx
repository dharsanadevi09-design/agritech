import React, { useEffect, useMemo, useState } from 'react';
import {
  Home,
  Calculator,
  MapPin,
  Users,
  User,
  Mic,
  Sprout,
  Globe,
  Download,
} from 'lucide-react';
import {
  AppTab,
  FarmerProfile,
  HarvestInput,
  Language,
  SaleHistoryItem,
  ViewMode,
  WeatherLive,
} from './types';
import { getDistrictById } from './data/agriData';
import { backendApi } from './api/backendApi';
import { UI_TEXT } from './i18n';
import { OnboardingScreen } from './components/OnboardingScreen';
import { HomeTab } from './components/HomeTab';
import { PlanTab } from './components/PlanTab';
import { MapTab } from './components/MapTab';
import { BuyersTab } from './components/BuyersTab';
import { ProfileTab } from './components/ProfileTab';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { AnimatedBackground } from './components/AnimatedBackground';
import { ParsedCommand } from './engine/voiceParser';
import { speakText } from './services/speech';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [viewMode, setViewMode] = useState<ViewMode>('farmer');
  const [tab, setTab] = useState<AppTab>('home');
  const [farmer, setFarmer] = useState<FarmerProfile | null>(() =>
    backendApi.getFarmerProfile()
  );
  const [history, setHistory] = useState<SaleHistoryItem[]>(() =>
    backendApi.getHistory()
  );
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [justSaved, setJustSaved] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(
    null
  );

  const district = useMemo(
    () => getDistrictById(farmer?.districtId ?? 'dindigul'),
    [farmer?.districtId]
  );

  const [weather, setWeather] = useState<WeatherLive>({
    tempC: district.defaultTempC,
    humidityPct: district.defaultHumidity,
    windKmh: 12,
    condition: 'Sunny / Warm',
    source: 'cached',
    updatedAt: 'Loading...',
  });

  const [input, setInput] = useState<HarvestInput>({
    cropId: farmer?.mainCrop ?? 'tomato',
    crates: 80,
    ambientTempC: district.defaultTempC,
    humidityPct: district.defaultHumidity,
    transportDelayHours: 14,
    arrivalSurgePct: Math.round(district.arrivalPressure * 100),
    storageDays: 7,
    hasColdStoreAccess: true,
  });

  // Listen for PWA install prompt
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // Fetch real live weather whenever district changes
  useEffect(() => {
    let active = true;
    backendApi.fetchLiveWeather(district).then((w) => {
      if (!active) return;
      setWeather(w);
      setInput((prev) => ({
        ...prev,
        ambientTempC: w.tempC,
        humidityPct: w.humidityPct,
        arrivalSurgePct: Math.round(district.arrivalPressure * 100),
      }));
    });
    return () => {
      active = false;
    };
  }, [district.id]);

  const { marketNodes, forecast } = useMemo(
    () => backendApi.computeForecast(input, district),
    [input, district]
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const handleOnboardingComplete = (profile: FarmerProfile) => {
    backendApi.saveFarmerProfile(profile);
    setFarmer(profile);
    setInput((prev) => ({ ...prev, cropId: profile.mainCrop }));
    setTab('home');
    showToast(`Welcome ${profile.name}! Account created.`);
  };

  const handleVoiceCommand = (cmd: ParsedCommand) => {
    const nextLang = cmd.switchLang ?? lang;
    if (cmd.switchLang) setLang(cmd.switchLang);

    const patch: Partial<HarvestInput> = {};
    if (cmd.cropId) patch.cropId = cmd.cropId;
    if (cmd.crates !== undefined) patch.crates = cmd.crates;
    if (cmd.transportDelayHours !== undefined) patch.transportDelayHours = cmd.transportDelayHours;
    if (cmd.storageDays !== undefined) patch.storageDays = cmd.storageDays;
    if (cmd.ambientTempC !== undefined) patch.ambientTempC = cmd.ambientTempC;
    if (cmd.hasColdStoreAccess !== undefined) patch.hasColdStoreAccess = cmd.hasColdStoreAccess;

    const mergedInput = { ...input, ...patch };
    if (Object.keys(patch).length > 0) {
      setInput(mergedInput);
    }

    if (cmd.switchMode) setViewMode(cmd.switchMode);
    if (cmd.switchTab) setTab(cmd.switchTab);

    if (cmd.speakAdvice || Object.keys(patch).length > 0) {
      const updated = backendApi.computeForecast(mergedInput, district);
      setTimeout(() => {
        speakText(updated.forecast.voiceScript[nextLang], nextLang);
      }, 220);
    }
    showToast(cmd.summaryText);
  };

  const handleSavePlan = () => {
    const item: SaleHistoryItem = {
      id: `plan-${Date.now()}`,
      date: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      cropId: input.cropId,
      crates: input.crates,
      kg: forecast.totalKg,
      recommendedOption: forecast.winner.title.en,
      expectedProfit: forecast.winner.expectedNet,
      savedAmount: Math.max(0, forecast.winner.expectedNet - forecast.worstScenario.expectedNet),
    };
    const updated = backendApi.addHistoryItem(item);
    setHistory(updated);
    setJustSaved(true);
    showToast('Harvest plan saved to your history!');
    setTimeout(() => setJustSaved(false), 2000);
  };

  const handleChangeDistrict = (districtId: string) => {
    if (!farmer) return;
    const nextDist = getDistrictById(districtId);
    const updatedFarmer = { ...farmer, districtId, village: nextDist.name };
    backendApi.saveFarmerProfile(updatedFarmer);
    setFarmer(updatedFarmer);
    showToast(`Switched location to ${nextDist.name}`);
  };

  const handleFeedback = (id: string, actualPriceKg: number) => {
    const updated = backendApi.updateHistoryFeedback(id, actualPriceKg);
    setHistory(updated);
    showToast('Thank you! Feedback saved to improve AI accuracy.');
  };

  const handleResetFarmer = () => {
    backendApi.clearFarmerProfile();
    setFarmer(null);
    setTab('home');
    setViewMode('farmer');
  };

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  if (!farmer) {
    return (
      <OnboardingScreen
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'ta' : 'en'))}
        onComplete={handleOnboardingComplete}
      />
    );
  }

  const t = UI_TEXT[lang];
  const navItems: { id: AppTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: t.tabHome, icon: <Home className="w-5 h-5" /> },
    { id: 'plan', label: t.tabPlan, icon: <Calculator className="w-5 h-5" /> },
    { id: 'map', label: t.tabMap, icon: <MapPin className="w-5 h-5" /> },
    { id: 'match', label: t.tabMatch, icon: <Users className="w-5 h-5" /> },
    { id: 'profile', label: t.tabProfile, icon: <User className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#DAE9DE] via-[#EAF4EC] to-[#F3EFE2] flex justify-center relative overflow-x-hidden">
      <AnimatedBackground variant="app" />
      {/* Mobile-first App Shell */}
      <div className="w-full max-w-[460px] min-h-screen bg-[#F4F7F2]/88 backdrop-blur-sm flex flex-col shadow-2xl relative z-10">
        {/* Sticky App Top Bar */}
        <header className="sticky top-0 z-30 bg-[#123526] text-white px-4 py-3 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-400/20 border border-emerald-300/40 flex items-center justify-center">
              <Sprout className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h1 className="text-sm font-black tracking-tight leading-none">
                {t.appName}
              </h1>
              <span className="text-[10px] text-emerald-200 font-semibold">
                {lang === 'ta' ? district.nameTa : district.name}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {installPrompt && (
              <button
                onClick={handleInstall}
                className="bg-amber-400 text-slate-950 text-[10px] font-extrabold px-2 py-1 rounded-full flex items-center gap-1"
              >
                <Download className="w-3 h-3" />
                {t.installApp}
              </button>
            )}
            <button
              onClick={() => {
                setViewMode((m) => (m === 'farmer' ? 'expert' : 'farmer'));
                setTab('plan');
              }}
              className={`text-[10.5px] font-extrabold px-2.5 py-1 rounded-full border transition ${
                viewMode === 'expert'
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-white/15 text-white border-white/25'
              }`}
            >
              {viewMode === 'expert' ? '★ Expert' : 'Farmer'}
            </button>
            <button
              onClick={() => setLang((l) => (l === 'en' ? 'ta' : 'en'))}
              className="flex items-center gap-1 bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[10.5px] font-bold px-2.5 py-1 rounded-full"
            >
              <Globe className="w-3 h-3" />
              {lang === 'en' ? 'தமிழ்' : 'EN'}
            </button>
          </div>
        </header>

        {/* Scrollable Screen Content */}
        <main key={tab} className="flex-1 px-3.5 pt-3.5 pb-28 overflow-y-auto screen-enter">
          {tab === 'home' && (
            <HomeTab
              farmer={farmer}
              district={district}
              weather={weather}
              forecast={forecast}
              history={history}
              lang={lang}
              onNavigate={setTab}
              onOpenVoice={() => setVoiceOpen(true)}
            />
          )}
          {tab === 'plan' && (
            <PlanTab
              input={input}
              onChangeInput={(patch) => setInput((prev) => ({ ...prev, ...patch }))}
              forecast={forecast}
              district={district}
              marketNodes={marketNodes}
              lang={lang}
              viewMode={viewMode}
              onToggleMode={setViewMode}
              onSavePlan={handleSavePlan}
              justSaved={justSaved}
            />
          )}
          {tab === 'map' && (
            <MapTab
              district={district}
              marketNodes={marketNodes}
              transportDelayHours={input.transportDelayHours}
              lang={lang}
            />
          )}
          {tab === 'match' && (
            <BuyersTab
              forecast={forecast}
              cropId={input.cropId}
              crates={input.crates}
              lang={lang}
            />
          )}
          {tab === 'profile' && (
            <ProfileTab
              farmer={farmer}
              history={history}
              lang={lang}
              onChangeDistrict={handleChangeDistrict}
              onFeedbackSubmit={handleFeedback}
              onResetFarmer={handleResetFarmer}
            />
          )}
        </main>

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 max-w-[390px] w-[calc(100%-32px)] bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow-xl text-center border border-emerald-500/40">
            {toast}
          </div>
        )}

        {/* Persistent Floating Voice Assistant Button */}
        <button
          onClick={() => setVoiceOpen(true)}
          aria-label="Open Voice Assistant"
          className="fixed bottom-[76px] right-4 sm:right-[calc(50%-216px)] z-30 flex items-center gap-1.5 bg-gradient-to-r from-[#123526] to-[#059669] hover:brightness-110 active:scale-95 text-white text-xs font-extrabold px-4 py-3 rounded-full shadow-2xl border-2 border-white transition"
        >
          <Mic className="w-4 h-4 text-amber-300" />
          <span>{t.voiceFab}</span>
        </button>

        {/* Bottom App Navigation Bar */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[460px] z-30 bg-white/95 backdrop-blur border-t border-slate-200 px-2 pt-2 safe-pb flex justify-around shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl transition ${
                  active
                    ? 'text-[#123526] bg-emerald-50'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <span className={active ? 'scale-105 transition' : ''}>
                  {item.icon}
                </span>
                <span className="text-[10.5px] font-extrabold">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Voice Assistant Modal */}
        <VoiceAssistantModal
          open={voiceOpen}
          onClose={() => setVoiceOpen(false)}
          lang={lang}
          currentInput={input}
          onExecuteCommand={handleVoiceCommand}
        />
      </div>
    </div>
  );
}
