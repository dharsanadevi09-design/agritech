import React, { useEffect, useMemo, useState } from 'react';
import {
  Home,
  Store,
  Calculator,
  MapPin,
  Users,
  User,
  Mic,
  Globe,
  Download,
  Menu,
  ArrowLeft,
} from 'lucide-react';
import {
  AppTab,
  BuyerOrder,
  FarmerProfile,
  HarvestInput,
  HarvestStockItem,
  Language,
  LocationPermissionState,
  SaleHistoryItem,
  SalesLedgerEntry,
  ViewMode,
  WeatherForecastBundle,
  WeatherLive,
} from './types';
import { buildOrderFromOffer, createDemoIncomingOrders, createInitialLedgerEntries, todayIso } from './engine/orderCalc';
import { SalesCalendarPanel } from './components/SalesCalendarPanel';
import { TopVoiceWizard } from './components/TopVoiceWizard';
import { ForecastFlow } from './components/ForecastFlow';
import { MoreMenu, MoreSection } from './components/MoreMenu';
import { getDistrictById, findNearestDistrict, CROPS } from './data/agriData';
import { backendApi, LiveMandiPrice } from './api/backendApi';
import { UI_TEXT } from './i18n';
import { OnboardingScreen } from './components/OnboardingScreen';
import { HomeTab } from './components/HomeTab';
import { MarketTab } from './components/MarketTab';
import { PlanTab } from './components/PlanTab';
import { MapTab } from './components/MapTab';
import { BuyersTab } from './components/BuyersTab';
import { ProfileTab } from './components/ProfileTab';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { AiGuideBar, buildContextualPrompt } from './components/AiGuideBar';
import { LocationPermissionModal } from './components/LocationPermissionModal';
import { AnimatedBackground } from './components/AnimatedBackground';
import { parseVoiceCommand, ParsedCommand } from './engine/voiceParser';
import { speakText, stopSpeaking, unlockSpeech } from './services/speech';
import {
  DbSyncResult,
  DbSyncState,
  isSupabaseConfigured,
  syncAllLocalDataToDb,
  syncFarmerToDb,
  syncForecastUpsert,
  syncLedgerUpsert,
  syncOrderDelete,
  syncOrderUpsert,
  syncStockDelete,
  syncStockUpsert,
} from './lib/supabaseClient';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [viewMode, setViewMode] = useState<ViewMode>('farmer');
  const [tab, setTab] = useState<AppTab>('plan');
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [mandiLoading, setMandiLoading] = useState(false);
  const [mandiError, setMandiError] = useState('');
  const [farmer, setFarmer] = useState<FarmerProfile | null>(() =>
    backendApi.getFarmerProfile()
  );
  const [dbState, setDbState] = useState<DbSyncState>(
    isSupabaseConfigured ? 'syncing' : 'not_configured'
  );
  const [dbError, setDbError] = useState('');
  const applyDbResult = (res: DbSyncResult) => {
    setDbState(res.state);
    setDbError(res.ok ? '' : res.error || '');
  };
  const [history, setHistory] = useState<SaleHistoryItem[]>(() =>
    backendApi.getHistory()
  );
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [autoVoiceGuide, setAutoVoiceGuide] = useState(true);
  const [lastAiAction, setLastAiAction] = useState('');
  const [toast, setToast] = useState('');
  const [locationPerm, setLocationPerm] = useState<LocationPermissionState>(() => {
    try {
      const saved = localStorage.getItem('agrisense_location_perm');
      if (saved === 'while_using') return 'while_using';
    } catch {
      // ignore
    }
    return 'prompt';
  });
  const [showLocModal, setShowLocModal] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState('');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [stock, setStock] = useState<HarvestStockItem[]>(() => {
    try {
      const raw = localStorage.getItem('agrisense_stock_v1');
      if (raw) return JSON.parse(raw) as HarvestStockItem[];
    } catch {
      // ignore
    }
    return [];
  });
  const [orders, setOrders] = useState<BuyerOrder[]>(() => {
    try {
      const raw = localStorage.getItem('agrisense_orders_v1');
      if (raw) return JSON.parse(raw) as BuyerOrder[];
    } catch {
      // ignore
    }
    return createDemoIncomingOrders(getDistrictById(farmer?.districtId ?? 'dindigul'), farmer?.mainCrop ?? 'tomato');
  });
  const [ledger, setLedger] = useState<SalesLedgerEntry[]>(() => {
    try {
      const raw = localStorage.getItem('agrisense_ledger_v1');
      if (raw) return JSON.parse(raw) as SalesLedgerEntry[];
    } catch {
      // ignore
    }
    return createInitialLedgerEntries(getDistrictById(farmer?.districtId ?? 'dindigul'));
  });
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(
    null
  );

  useEffect(() => {
    try {
      localStorage.setItem('agrisense_stock_v1', JSON.stringify(stock));
    } catch {
      // ignore
    }
  }, [stock]);

  useEffect(() => {
    try {
      localStorage.setItem('agrisense_orders_v1', JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem('agrisense_ledger_v1', JSON.stringify(ledger));
    } catch {
      // ignore
    }
  }, [ledger]);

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
  const [liveMandi, setLiveMandi] = useState<LiveMandiPrice>({
    source: 'estimated',
    modalPriceKg: null,
  });
  const [weather7d, setWeather7d] = useState<WeatherForecastBundle | null>(null);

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

  // Listen for PWA install prompt & online/offline status
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Fetch real live weather + 7-day rain/heat forecast whenever district changes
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
    backendApi.fetch7DayWeatherForecast(district).then((bundle) => {
      if (!active) return;
      setWeather7d(bundle);
    });
    return () => {
      active = false;
    };
  }, [district.id]);

  // Reset live price immediately when crop or district changes so stale prices can NEVER leak across crops!
  useEffect(() => {
    let active = true;
    setMandiLoading(true);
    setMandiError('');
    setLiveMandi({ source: 'estimated', cropId: input.cropId, district: district.name, modalPriceKg: null });
    backendApi
      .fetchLiveMandiPrice(district, input.cropId)
      .then((res) => {
        if (!active) return;
        setLiveMandi({ ...res, cropId: input.cropId, district: district.name });
        if (res.source !== 'live_agmarknet') {
          setMandiError('');
        }
      })
      .catch(() => {
        if (!active) return;
        setMandiError('Could not load live mandi rate — using saved data.');
      })
      .finally(() => {
        if (active) setMandiLoading(false);
      });
    return () => {
      active = false;
    };
  }, [district.id, input.cropId]);

  // Only trust liveMandi when it matches the CURRENT crop AND district!
  const activeLivePriceKg =
    liveMandi.source === 'live_agmarknet' &&
    liveMandi.cropId === input.cropId &&
    liveMandi.district === district.name
      ? liveMandi.modalPriceKg
      : null;

  const { marketNodes, forecast } = useMemo(
    () => backendApi.computeForecast(input, district, activeLivePriceKg),
    [input, district, activeLivePriceKg]
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  // Automatically sync existing farmer profile + data to Supabase on startup when configured
  useEffect(() => {
    if (!farmer) return;
    if (!isSupabaseConfigured) {
      setDbState('not_configured');
      return;
    }
    let active = true;
    setDbState('syncing');
    syncAllLocalDataToDb({ farmer, stock, orders, ledger, history }).then((res) => {
      if (active) applyDbResult(res);
    });
    return () => {
      active = false;
    };
    // Run once when farmer logs in / reloads; individual mutations sync incrementally below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [farmer?.id]);

  const handleAddStockItem = (item: HarvestStockItem) => {
    setStock((prev) => [item, ...prev]);
    if (item.status === 'listed') {
      const mktRate =
        activeLivePriceKg && item.cropId === input.cropId
          ? activeLivePriceKg
          : Math.max(5, Math.round(CROPS[item.cropId].basePriceKg * district.priceMultiplier));
      const buyerRate = Math.max(item.farmerPriceKg, Math.round(mktRate * 1.15));
      const newOrder = buildOrderFromOffer({
        stockId: item.id,
        cropId: item.cropId,
        buyerName: `${district.name} GreenRoots FPO`,
        buyerPhone: '+91 94872 33011',
        buyerVerified: true,
        qtyKg: item.qtyKg,
        buyerRateKg: buyerRate,
        marketRateKg: mktRate,
        distanceKm: 18,
        gstPct: 0,
        status: 'ordered',
      });
      setOrders((prev) => [newOrder, ...prev]);
      void syncStockUpsert(item).then((sr) => {
        applyDbResult(sr);
        if (sr.ok) void syncOrderUpsert(newOrder).then(applyDbResult);
      });
      showToast(
        lang === 'ta'
          ? `${CROPS[item.cropId].name.ta} விற்பனைக்கு — ஆர்டர் வந்தது!`
          : `${CROPS[item.cropId].name.en} listed — new order received!`
      );
    } else {
      void syncStockUpsert(item).then(applyDbResult);
      showToast(
        lang === 'ta'
          ? `${CROPS[item.cropId].name.ta} சேமிப்பில் சேர்க்கப்பட்டது!`
          : `${CROPS[item.cropId].name.en} saved to storage!`
      );
    }
  };

  const handleManualDbSync = async () => {
    if (!farmer) return;
    setDbState('syncing');
    setDbError('');
    const res = await syncAllLocalDataToDb({ farmer, stock, orders, ledger, history });
    applyDbResult(res);
    showToast(
      res.ok
        ? lang === 'ta'
          ? '☁️ Supabase-ல் சேமிக்கப்பட்டது!'
          : '☁️ Synced to Supabase database!'
        : res.error || 'Sync failed'
    );
  };

  const handleOnboardingComplete = (profile: FarmerProfile) => {
    backendApi.saveFarmerProfile(profile);
    setFarmer(profile);
    setInput((prev) => ({ ...prev, cropId: profile.mainCrop }));
    setTab('home');
    void syncFarmerToDb(profile).then(applyDbResult);
    showToast(
      lang === 'ta'
        ? `வணக்கம் ${profile.name}! கணக்கு தொடங்கப்பட்டது.`
        : `Welcome ${profile.name}! Account created.`
    );
    if (autoVoiceGuide) {
      const nextDist = getDistrictById(profile.districtId);
      const nextCrop = CROPS[profile.mainCrop];
      const homePrompt = buildContextualPrompt(
        'home',
        viewMode,
        nextDist,
        nextCrop,
        input.crates,
        profile.name
      );
      stopSpeaking();
      speakText(homePrompt.question[lang], lang);
    }
  };

  const handleVoiceCommand = async (
    cmd: ParsedCommand,
    rawQuestion: string,
    stayOnCurrentTab = false
  ): Promise<{ reply: string; source: 'gemini_live' | 'local'; reason?: string }> => {
    const nextLang = cmd.switchLang ?? lang;
    if (cmd.switchLang) setLang(cmd.switchLang);

    let nextDistrict = district;
    if (cmd.districtId && farmer) {
      nextDistrict = getDistrictById(cmd.districtId);
      const updatedFarmer = {
        ...farmer,
        districtId: nextDistrict.id,
        village: nextDistrict.name,
      };
      backendApi.saveFarmerProfile(updatedFarmer);
      setFarmer(updatedFarmer);
    }

    const patch: Partial<HarvestInput> = {};
    if (cmd.cropId) patch.cropId = cmd.cropId;
    if (cmd.crates !== undefined) patch.crates = cmd.crates;
    if (cmd.transportDelayHours !== undefined) patch.transportDelayHours = cmd.transportDelayHours;
    if (cmd.storageDays !== undefined) patch.storageDays = cmd.storageDays;
    if (cmd.ambientTempC !== undefined) patch.ambientTempC = cmd.ambientTempC;
    if (cmd.hasColdStoreAccess !== undefined) patch.hasColdStoreAccess = cmd.hasColdStoreAccess;

    const mergedInput: HarvestInput = {
      ...input,
      ...patch,
      ...(cmd.districtId
        ? {
            ambientTempC: patch.ambientTempC ?? nextDistrict.defaultTempC,
            humidityPct: nextDistrict.defaultHumidity,
            arrivalSurgePct: Math.round(nextDistrict.arrivalPressure * 100),
          }
        : {}),
    };

    if (Object.keys(patch).length > 0 || cmd.districtId) {
      setInput(mergedInput);
    }

    if (cmd.switchMode) setViewMode(cmd.switchMode);
    // Keep inline guide conversations right on the page unless user explicitly asks to open another tab
    if (cmd.switchTab && (!stayOnCurrentTab || ['map_query', 'buyer_query', 'market_query', 'mode_switch'].includes(cmd.intent))) {
      setTab(cmd.switchTab);
    }

    // Fetch FRESH live mandi price for the EXACT asked crop & district BEFORE computing forecast or calling Gemini!
    const freshMandi = await backendApi.fetchLiveMandiPrice(nextDistrict, mergedInput.cropId);
    const matchedLiveKg =
      freshMandi.source === 'live_agmarknet' && freshMandi.modalPriceKg
        ? freshMandi.modalPriceKg
        : null;
    setLiveMandi({ ...freshMandi, cropId: mergedInput.cropId, district: nextDistrict.name });

    const { forecast: fresh } = backendApi.computeForecast(mergedInput, nextDistrict, matchedLiveKg);
    const cropInfo = CROPS[mergedInput.cropId];
    const localRate =
      matchedLiveKg ?? Math.round(cropInfo.basePriceKg * nextDistrict.priceMultiplier);
    const rateLabel = matchedLiveKg ? 'Live Agmarknet Govt Mandi' : 'Estimated Baseline';

    // Try real Google Gemini API via /api/ask-ai (safe Vercel serverless route!)
    const gemini = await backendApi.askGeminiAI({
      question: rawQuestion,
      lang: nextLang,
      district: nextDistrict.name,
      crop: cropInfo.name.en,
      crates: mergedInput.crates,
      kg: fresh.totalKg,
      localRateKg: localRate,
      rateSource: rateLabel,
      tempC: mergedInput.ambientTempC,
      humidityPct: mergedInput.humidityPct,
      bestPlan: fresh.winner.title.en,
      bestNet: fresh.winner.expectedNet,
      worstPlan: fresh.worstScenario.title.en,
      worstLostCrates: fresh.worstScenario.lostCrates,
      topRisk: `${fresh.topBottleneck.label.en} (${fresh.topBottleneck.lossPct}%)`,
    });

    if (gemini.source === 'gemini_live' && gemini.reply) {
      speakText(gemini.reply, nextLang);
      showToast(cmd.summaryText || '✨ Gemini AI answered!');
      return { reply: gemini.reply, source: 'gemini_live' };
    }

    // Smart instant local fallback (zero API key / offline safe!)
    let reply = '';
    if (cmd.intent === 'greeting') {
      reply =
        nextLang === 'ta'
          ? `வணக்கம் ${farmer?.name ?? ''}! ${nextDistrict.nameTa} மண்டி விலை, பயிர் சாகுபடி, குளிர் சேமிப்பு அல்லது வானிலை பற்றி எதுவும் கேளுங்கள்.`
          : `Vanakkam ${farmer?.name ?? ''}! Ask me anything about ${nextDistrict.name} prices, cold storage, spoilage loss, or best buyers.`;
    } else if (cmd.intent === 'district') {
      reply =
        nextLang === 'ta'
          ? `${nextDistrict.nameTa} மாவட்டத்திற்கு மாற்றியாச்சு. தற்போதைய ${cropInfo.name.ta} மொத்த விலை ₹${localRate}/கிலோ (${matchedLiveKg ? 'Live Agmarknet' : 'Estimated'}).`
          : `Switched to ${nextDistrict.name}. Current ${cropInfo.name.en} wholesale rate is ₹${localRate}/kg (${matchedLiveKg ? 'Live Agmarknet' : 'Estimated'}) at ${nextDistrict.localMandiName}.`;
    } else if (cmd.intent === 'price_query') {
      reply =
        nextLang === 'ta'
          ? `${nextDistrict.nameTa} மண்டியில் ${cropInfo.name.ta} மொத்த விலை ~₹${localRate}/கிலோ (${matchedLiveKg ? 'Live Agmarknet' : 'Estimated — கடை சில்லறை விலை மாறுபடலாம்'}).`
          : `${cropInfo.name.en} wholesale mandi rate in ${nextDistrict.name}: ~₹${localRate}/kg (${matchedLiveKg ? 'Live Agmarknet' : 'Estimated baseline — retail shop rates can be higher'}).`;
    } else if (cmd.intent === 'loss_query') {
      reply =
        nextLang === 'ta'
          ? `${cropInfo.name.ta} அதிக அபாயம்: ${fresh.topBottleneck.label.ta} (${fresh.topBottleneck.lossPct}%). வெளியில் வைத்தால் சுமார் ${fresh.worstScenario.lostCrates} ${cropInfo.unitLabel.ta} அழுகும்.`
          : `Top risk for ${cropInfo.name.en}: ${fresh.topBottleneck.label.en} (${fresh.topBottleneck.lossPct}%). Keeping outside risks losing ~${fresh.worstScenario.lostCrates} ${cropInfo.unitLabel.en}.`;
    } else if (cmd.intent === 'buyer_query') {
      const top = fresh.buyerMatches[0];
      reply =
        nextLang === 'ta'
          ? `சிறந்த வாங்குபவர்: ${top.node.name} (${top.score}% match) — நிகரம் ₹${top.netPayout.toLocaleString('en-IN')}.`
          : `Top buyer match: ${top.node.name} (${top.score}% match) — est. payout ₹${top.netPayout.toLocaleString('en-IN')}.`;
    } else if (cmd.intent === 'map_query') {
      reply =
        nextLang === 'ta'
          ? `${nextDistrict.nameTa} வரைபடம் திறக்கப்பட்டது — மண்டி, குளிர் சேமிப்பு மற்றும் பாதை அபாயத்தை பாருங்கள்.`
          : `Opened ${nextDistrict.name} map with mandis, cold storage, and route risk lines.`;
    } else if (cmd.intent === 'market_query') {
      reply =
        nextLang === 'ta'
          ? `உழவர் சந்தை திறக்கப்பட்டது — 64 காய்கறிகள், பழங்கள் & பூக்கள் மற்றும் விலை சார்ட் பாருங்கள்.`
          : `Opened Farmers' Market with 64 Fruits, Vegetables & Flowers plus rate charts.`;
    } else if (cmd.intent === 'unknown') {
      reply =
        nextLang === 'ta'
          ? `"${rawQuestion}" கேள்விக்கு நேரடி Gemini AI பதில் பெற Vercel-ல் GEMINI_API_KEY சேர்க்க வேண்டும். இப்போது "மதுரை தக்காளி விலை" அல்லது "80 கிரேட் தக்காளி" என கேளுங்கள்.`
          : `For free-form questions like "${rawQuestion}", connect GEMINI_API_KEY on Vercel. Right now you can ask crop rates (e.g. "Apple rate", "Madurai tomato rate"), storage plans, or districts!`;
    } else {
      reply = fresh.voiceScript[nextLang];
    }

    if (cmd.intent !== 'unknown') {
      setTimeout(() => {
        speakText(reply, nextLang);
      }, 150);
    }
    showToast(cmd.summaryText || reply);
    return { reply, source: 'local', reason: gemini.reason };
  };

  const aiPrompt = useMemo(
    () =>
      buildContextualPrompt(
        tab,
        viewMode,
        district,
        CROPS[input.cropId],
        input.crates,
        farmer?.name ?? 'Farmer',
        lastAiAction
      ),
    [tab, viewMode, district, input.cropId, input.crates, farmer?.name, lastAiAction]
  );

  // Speaks the page-specific AI question SYNCHRONOUSLY inside user click gestures
  // so Chrome/Android/iOS browsers never block automatic voice guidance!
  const speakPageQuestion = (
    nextTab: AppTab,
    opts?: {
      mode?: ViewMode;
      dist?: typeof district;
      cropId?: typeof input.cropId;
      action?: string;
      langOverride?: Language;
    }
  ) => {
    if (!autoVoiceGuide) return;
    const targetLang = opts?.langOverride ?? lang;
    const targetMode = opts?.mode ?? viewMode;
    const targetDist = opts?.dist ?? district;
    const targetCrop = CROPS[opts?.cropId ?? input.cropId];
    const nextPrompt = buildContextualPrompt(
      nextTab,
      targetMode,
      targetDist,
      targetCrop,
      input.crates,
      farmer?.name ?? 'Farmer',
      opts?.action
    );
    stopSpeaking();
    speakText(nextPrompt.question[targetLang], targetLang);
  };

  const goToTab = (next: AppTab) => {
    setLastAiAction('');
    setTab(next);
    speakPageQuestion(next);
  };

  const handleQuickPromptReply = async (command: string) => {
    const cmd = parseVoiceCommand(command, input);
    return handleVoiceCommand(cmd, command, true);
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
    void syncForecastUpsert(item, district.id).then(applyDbResult);
    showToast(
      lang === 'ta'
        ? 'அறுவடை திட்டம் வரலாற்றில் சேமிக்கப்பட்டது!'
        : 'Harvest plan saved to your history!'
    );
    setTimeout(() => setJustSaved(false), 2000);
  };

  const handleChangeDistrict = (districtId: string) => {
    if (!farmer) return;
    const nextDist = getDistrictById(districtId);
    const updatedFarmer = { ...farmer, districtId, village: nextDist.name };
    backendApi.saveFarmerProfile(updatedFarmer);
    setFarmer(updatedFarmer);
    void syncFarmerToDb(updatedFarmer).then(applyDbResult);
    const action =
      lang === 'ta'
        ? `${nextDist.nameTa} மாற்றப்பட்டது`
        : `Switched to ${nextDist.name}`;
    setLastAiAction(action);
    speakPageQuestion(tab, { dist: nextDist, action });
    showToast(
      lang === 'ta'
        ? `இடம் ${nextDist.nameTa} என மாற்றப்பட்டது`
        : `Switched location to ${nextDist.name}`
    );
  };

  const handleFeedback = (id: string, actualPriceKg: number) => {
    const updated = backendApi.updateHistoryFeedback(id, actualPriceKg);
    setHistory(updated);
    const target = updated.find((h) => h.id === id);
    if (target) void syncForecastUpsert(target, district.id).then(applyDbResult);
    showToast(
      lang === 'ta'
        ? 'நன்றி! AI துல்லியத்தை உயர்த்த உங்கள் கருத்து சேமிக்கப்பட்டது.'
        : 'Thank you! Feedback saved to improve AI accuracy.'
    );
  };

  // Ask native-style Location Permission right after entering the app!
  useEffect(() => {
    if (farmer && locationPerm === 'prompt') {
      const timer = setTimeout(() => setShowLocModal(true), 450);
      return () => clearTimeout(timer);
    }
  }, [farmer?.id, locationPerm]);

  const handleAllowLocation = (mode: 'while_using' | 'only_this_time') => {
    setLocError('');
    setLocating(true);
    const applyGrant = (coords: { lat: number; lng: number } | null) => {
      setLocationPerm(mode);
      if (mode === 'while_using') {
        try {
          localStorage.setItem('agrisense_location_perm', 'while_using');
        } catch {
          // ignore
        }
      }
      if (coords) {
        setUserCoords(coords);
        const nearest = findNearestDistrict(coords.lat, coords.lng);
        if (farmer && nearest.id !== farmer.districtId) {
          const updated = { ...farmer, districtId: nearest.id, village: nearest.name };
          backendApi.saveFarmerProfile(updated);
          setFarmer(updated);
        }
      }
      setLocating(false);
      setShowLocModal(false);
      showToast(
        mode === 'while_using'
          ? lang === 'ta'
            ? '📍 இருப்பிடம் ON — வரைபடம் திறக்கப்பட்டது!'
            : '📍 Location ON — Buyer & Mandi map unlocked!'
          : lang === 'ta'
          ? '📍 இந்த முறை மட்டும் இருப்பிடம் ON!'
          : '📍 Location ON for this session only!'
      );
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => applyGrant({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => applyGrant(null), // fallback to selected district center cleanly
        { timeout: 5500 }
      );
    } else {
      applyGrant(null);
    }
  };

  const handleDenyLocation = () => {
    setLocationPerm('denied');
    setShowLocModal(false);
    showToast(
      lang === 'ta'
        ? 'இருப்பிடம் OFF — பாதுகாப்பிற்காக வரைபடம் பூட்டப்பட்டுள்ளது.'
        : 'Location OFF — map pins stay locked for privacy.'
    );
  };

  const handleResetFarmer = () => {
    backendApi.clearFarmerProfile();
    localStorage.removeItem('agrisense_location_perm');
    setLocationPerm('prompt');
    setUserCoords(null);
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
  const pendingOrdersCount = orders.filter((o) => o.status === 'ordered').length;
  const openMoreSection = (section: MoreSection) => {
    setShowMoreMenu(false);
    if (section === 'calendar') {
      setCalendarOpen(true);
    } else if (section === 'orders') {
      setTab('home');
    } else if (section === 'buyers') {
      setTab('match');
    } else if (section === 'map') {
      setTab('map');
    } else if (section === 'ml') {
      setViewMode('expert');
      setTab('plan');
    } else if (section === 'profile') {
      setTab('profile');
    }
  };
  const navItems: { id: 'check' | 'market' | 'more'; label: string; icon: React.ReactNode }[] = [
    { id: 'check', label: lang === 'ta' ? 'கணக்கிடு' : 'Check', icon: <Calculator className="w-5 h-5" /> },
    { id: 'market', label: lang === 'ta' ? 'சந்தை' : 'Market', icon: <Store className="w-5 h-5" /> },
    { id: 'more', label: lang === 'ta' ? 'மேலும்' : 'More', icon: <Menu className="w-5 h-5" /> },
  ];
  // Silence unused icon lint if Home/MapPin/Users are referenced elsewhere
  void Home;
  void MapPin;
  void Users;

  return (
    <div className="h-[100dvh] overflow-hidden bg-gradient-to-b from-[#DCEEE2] via-[#ECF6EE] to-[#F3F7EE] flex justify-center relative">
      <AnimatedBackground variant="app" />
      {/* Mobile-first Glass App Shell: reveals live animated farm background */}
      <div className="w-full max-w-[460px] h-[100dvh] glass-shell flex flex-col shadow-2xl relative z-10 overflow-hidden">
        {/* CONSTANT Frosted Glass Header */}
        <header className="shrink-0 z-30 glass-header text-white px-4 py-2.5 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2.5">
            <img
              src="/app-icon-192.png"
              alt="AgriSense AI Logo"
              className="w-9 h-9 rounded-xl bg-white p-0.5 object-contain shadow-sm"
            />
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
                aria-label={t.installApp}
                title={t.installApp}
                className="w-8 h-8 bg-amber-400 text-slate-950 rounded-full flex items-center justify-center"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => {
                unlockSpeech();
                setWizardOpen((v) => !v);
              }}
              aria-label="Step-by-step AI voice"
              title="AI Voice"
              className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition ${
                wizardOpen
                  ? 'bg-red-500 text-white border-white animate-pulse'
                  : 'bg-emerald-500 text-white border-emerald-200 hover:bg-emerald-400'
              }`}
            >
              <Mic className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                const nextMode: ViewMode = viewMode === 'farmer' ? 'expert' : 'farmer';
                setViewMode(nextMode);
                setLastAiAction('');
                setTab('plan');
                speakPageQuestion('plan', { mode: nextMode });
              }}
              className={`text-[10.5px] font-extrabold px-2.5 py-1 rounded-full border transition ${
                viewMode === 'expert'
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-white/15 text-white border-white/25'
              }`}
            >
              {viewMode === 'expert'
                ? lang === 'ta'
                  ? '★ நிபுணர்'
                  : '★ Expert'
                : lang === 'ta'
                ? 'விவசாயி'
                : 'Farmer'}
            </button>
            <button
              onClick={() => {
                const nextLang: Language = lang === 'en' ? 'ta' : 'en';
                setLang(nextLang);
                speakPageQuestion(tab, { langOverride: nextLang });
              }}
              className="flex items-center gap-1 bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[10.5px] font-bold px-2.5 py-1 rounded-full"
            >
              <Globe className="w-3 h-3" />
              {lang === 'en' ? 'தமிழ்' : 'EN'}
            </button>
            <button
              onClick={() => goToTab('profile')}
              aria-label="Open Farmer Profile"
              className={`w-8 h-8 rounded-full flex items-center justify-center border transition ${
                tab === 'profile'
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-white/15 text-white border-white/25 hover:bg-white/25'
              }`}
            >
              <User className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Global Top Step-by-Step AI Voice Q&A Wizard */}
        <TopVoiceWizard
          open={wizardOpen}
          tab={tab}
          lang={lang}
          district={district}
          input={input}
          onClose={() => setWizardOpen(false)}
          onOpenFullVoice={() => {
            setWizardOpen(false);
            setVoiceOpen(true);
          }}
          onAddStock={handleAddStockItem}
          onUpdateInput={(patch) => setInput((prev) => ({ ...prev, ...patch }))}
          onChangeDistrict={handleChangeDistrict}
          onConfirmTopBuyer={() => {
            const top = forecast.buyerMatches.find((m) => m.trust.verdict !== 'suspicious');
            if (!top) return;
            const crop = CROPS[input.cropId];
            const mktRate = activeLivePriceKg ?? Math.round(crop.basePriceKg * district.priceMultiplier);
            const ord = buildOrderFromOffer({
              cropId: input.cropId,
              buyerName: top.node.name,
              buyerPhone: top.node.phone,
              buyerVerified: top.node.verified,
              qtyKg: input.crates * crop.crateKg,
              buyerRateKg: top.node.pricePerKg ?? mktRate,
              marketRateKg: mktRate,
              distanceKm: top.node.distanceKm,
              gstPct: 0,
              status: 'ordered',
            });
            setOrders((prev) => [ord, ...prev]);
            void syncOrderUpsert(ord).then(applyDbResult);
            setTab('home');
            showToast(lang === 'ta' ? 'ஆர்டர் முகப்பில் வந்தது!' : 'Ordered! Check Home.');
          }}
          onToast={showToast}
        />

        {/* ONLY Middle Content Scrolls */}
        <main key={showMoreMenu ? 'more' : `${tab}-${viewMode}`} className="flex-1 min-h-0 px-3.5 pt-3.5 pb-6 overflow-y-auto overscroll-contain screen-enter">
          {showMoreMenu ? (
            <MoreMenu
              lang={lang}
              pendingOrdersCount={pendingOrdersCount}
              onSelect={openMoreSection}
            />
          ) : (
            <>
              {/* Quick back-to-More bar when inside a More sub-page */}
              {['home', 'map', 'match', 'profile'].includes(tab) && (
                <button
                  type="button"
                  onClick={() => setShowMoreMenu(true)}
                  className="mb-2 inline-flex items-center gap-1.5 glass-card rounded-full px-3 py-1 text-xs font-extrabold text-slate-900"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{lang === 'ta' ? 'மேலும்' : 'More'}</span>
                </button>
              )}

              {/* Default 3-Step PS-04 Flow (Farmer mode on Check tab) */}
              {tab === 'plan' && viewMode === 'farmer' && (
                <ForecastFlow
                  input={input}
                  district={district}
                  forecast={forecast}
                  lang={lang}
                  isOffline={isOffline}
                  mandiLoading={mandiLoading}
                  mandiError={mandiError}
                  onChangeInput={(patch) => setInput((prev) => ({ ...prev, ...patch }))}
                  onChangeDistrict={handleChangeDistrict}
                />
              )}

              {/* Optional AI Guide Bar shown inside Expert & sub-pages (keeps 3-step Check ultra-clean!) */}
              {!(tab === 'plan' && viewMode === 'farmer') && (
                <AiGuideBar
                  prompt={aiPrompt}
                  lang={lang}
                  autoSpeak={autoVoiceGuide}
                  onToggleAutoSpeak={() => setAutoVoiceGuide((v) => !v)}
                  onUserReply={handleQuickPromptReply}
                  onOpenFullVoice={() => setVoiceOpen(true)}
                />
              )}

          {tab === 'home' && (
            <HomeTab
              farmer={farmer}
              district={district}
              weather={weather}
              liveMandi={liveMandi}
              activeCropId={input.cropId}
              forecast={forecast}
              stock={stock}
              orders={orders}
              ledger={ledger}
              lang={lang}
              onNavigate={goToTab}
              onOpenCalendar={() => setCalendarOpen(true)}
              onAddStock={handleAddStockItem}
              onMoveToStore={(id) => {
                const updatedStock = stock.map((s) =>
                  s.id === id ? { ...s, status: 'stored' as const, storedAt: todayIso() } : s
                );
                setStock(updatedStock);
                const changed = updatedStock.find((s) => s.id === id);
                if (changed) void syncStockUpsert(changed).then(applyDbResult);
                showToast(lang === 'ta' ? 'சேமிப்பிற்கு மாற்றப்பட்டது ❄️' : 'Moved to Storage ❄️');
              }}
              onListForSale={(item) => {
                const listedItem: HarvestStockItem = { ...item, status: 'listed' };
                setStock((prev) =>
                  prev.map((s) => (s.id === item.id ? listedItem : s))
                );
                const mktRate =
                  activeLivePriceKg && item.cropId === input.cropId
                    ? activeLivePriceKg
                    : Math.max(5, Math.round(CROPS[item.cropId].basePriceKg * district.priceMultiplier));
                const buyerRate = Math.max(item.farmerPriceKg, Math.round(mktRate * 1.15));
                const newOrder = buildOrderFromOffer({
                  stockId: item.id,
                  cropId: item.cropId,
                  buyerName: `${district.name} GreenRoots FPO`,
                  buyerPhone: '+91 94872 33011',
                  buyerVerified: true,
                  qtyKg: item.qtyKg,
                  buyerRateKg: buyerRate,
                  marketRateKg: mktRate,
                  distanceKm: 18,
                  gstPct: 0,
                  status: 'ordered',
                });
                setOrders((prev) => [newOrder, ...prev]);
                void syncStockUpsert(listedItem).then((sr) => {
                  applyDbResult(sr);
                  if (sr.ok) void syncOrderUpsert(newOrder).then(applyDbResult);
                });
                showToast(
                  lang === 'ta'
                    ? 'விற்பனைக்கு வெளியிடப்பட்டது — ஆர்டர் வந்தது!'
                    : 'Listed for buyers — new order received!'
                );
              }}
              onDeleteStock={(id) => {
                setStock((prev) => prev.filter((s) => s.id !== id));
                void syncStockDelete(id).then(applyDbResult);
              }}
              onConfirmOrder={(orderId, gstPct) => {
                const target = orders.find((o) => o.id === orderId);
                if (!target) return;
                const gstAmount = Math.round((target.grossAmount * gstPct) / 100);
                const netProfit = Math.max(
                  0,
                  target.grossAmount - gstAmount - target.transportCost - target.spoilageLossAmount
                );
                const confirmedOrder: BuyerOrder = {
                  ...target,
                  status: 'confirmed',
                  gstPct,
                  gstAmount,
                  netProfit,
                  confirmedAt: todayIso(),
                };
                setOrders((prev) =>
                  prev.map((o) => (o.id === orderId ? confirmedOrder : o))
                );
                if (target.stockId) {
                  const soldItem = stock.find((s) => s.id === target.stockId);
                  setStock((prev) =>
                    prev.map((s) => (s.id === target.stockId ? { ...s, status: 'sold' } : s))
                  );
                  if (soldItem) {
                    void syncStockUpsert({ ...soldItem, status: 'sold' }).then(applyDbResult);
                  }
                }
                const ledgerEntry: SalesLedgerEntry = {
                  id: `sale-${orderId}`,
                  date: todayIso(),
                  cropId: target.cropId,
                  buyerName: target.buyerName,
                  qtyKg: target.qtyKg,
                  crates: target.crates,
                  buyerRateKg: target.buyerRateKg,
                  marketRateKg: target.marketRateKg,
                  gstAmount,
                  transportCost: target.transportCost,
                  netProfit,
                  extraGain: target.extraGainVsMarket,
                  status: 'order_placed',
                };
                setLedger((prev) => [ledgerEntry, ...prev]);
                void syncOrderUpsert(confirmedOrder).then((or) => {
                  applyDbResult(or);
                  if (or.ok) void syncLedgerUpsert(ledgerEntry, orderId).then(applyDbResult);
                });
                showToast(
                  lang === 'ta'
                    ? `✓ Order Placed! நிகர லாபம் ₹${netProfit.toLocaleString('en-IN')}`
                    : `✓ Order Placed! Net Profit ₹${netProfit.toLocaleString('en-IN')}`
                );
              }}
              onRejectOrder={(orderId) => {
                setOrders((prev) => prev.filter((o) => o.id !== orderId));
                void syncOrderDelete(orderId).then(applyDbResult);
              }}
            />
          )}
          {tab === 'market' && (
            <MarketTab
              district={district}
              selectedCropId={input.cropId}
              lang={lang}
              onSelectCrop={(cropId) => {
                setInput((prev) => ({ ...prev, cropId }));
                const cName = CROPS[cropId].name[lang];
                const action =
                  lang === 'ta' ? `${cName} தேர்வு செய்யப்பட்டது` : `Selected ${cName}`;
                setLastAiAction(action);
                setTab('plan');
                speakPageQuestion('plan', { cropId, action });
                showToast(
                  lang === 'ta'
                    ? `${cName} லாப & அபாய சார்ட் ஏற்றப்பட்டது!`
                    : 'Loaded crop profit & risk charts!'
                );
              }}
              onOpenDistrictSwitcher={() => setTab('profile')}
            />
          )}
          {tab === 'plan' && viewMode === 'expert' && (
            <PlanTab
              input={input}
              onChangeInput={(patch) => {
                setInput((prev) => ({ ...prev, ...patch }));
                if (patch.cropId) {
                  setLastAiAction(
                    lang === 'ta'
                      ? `${CROPS[patch.cropId].name.ta} மாற்றப்பட்டது`
                      : `Switched to ${CROPS[patch.cropId].name.en}`
                  );
                } else if (patch.hasColdStoreAccess !== undefined) {
                  setLastAiAction(
                    lang === 'ta'
                      ? patch.hasColdStoreAccess
                        ? 'குளிர் சேமிப்பு ON'
                        : 'குளிர் சேமிப்பு OFF'
                      : patch.hasColdStoreAccess
                      ? 'Cold Storage ON'
                      : 'Cold Storage OFF'
                  );
                }
              }}
              forecast={forecast}
              district={district}
              weather7d={weather7d}
              marketNodes={marketNodes}
              lang={lang}
              viewMode={viewMode}
              onToggleMode={(nextMode) => {
                setViewMode(nextMode);
                setLastAiAction('');
                speakPageQuestion('plan', { mode: nextMode });
              }}
              onSavePlan={handleSavePlan}
              justSaved={justSaved}
              activeLiveMandiKg={activeLivePriceKg}
              onSelectCropDistrict={(nextCropId, nextDistrictId) => {
                const targetDist = getDistrictById(nextDistrictId);
                if (farmer && nextDistrictId !== farmer.districtId) {
                  const updated = {
                    ...farmer,
                    districtId: targetDist.id,
                    village: targetDist.name,
                  };
                  backendApi.saveFarmerProfile(updated);
                  setFarmer(updated);
                }
                setInput((prev) => ({ ...prev, cropId: nextCropId }));
                setViewMode('expert');
                showToast(
                  lang === 'ta'
                    ? `${CROPS[nextCropId].name.ta} • ${targetDist.nameTa} சார்ட் ஏற்றப்பட்டது!`
                    : `Loaded ${CROPS[nextCropId].name.en} • ${targetDist.name}!`
                );
              }}
            />
          )}
          {tab === 'map' && (
            <MapTab
              district={district}
              activeCropId={input.cropId}
              marketNodes={marketNodes}
              transportDelayHours={input.transportDelayHours}
              lang={lang}
              locationPerm={locationPerm}
              userCoords={userCoords}
              onRequestLocation={() => setShowLocModal(true)}
            />
          )}
          {tab === 'match' && (
            <BuyersTab
              forecast={forecast}
              cropId={input.cropId}
              crates={input.crates}
              lang={lang}
              baselinePriceKg={
                activeLivePriceKg ?? Math.round(CROPS[input.cropId].basePriceKg * district.priceMultiplier)
              }
              onPlaceBuyerOrder={(p) => {
                const crop = CROPS[input.cropId];
                const marketRate =
                  activeLivePriceKg ?? Math.round(crop.basePriceKg * district.priceMultiplier);
                const ord = buildOrderFromOffer({
                  cropId: input.cropId,
                  buyerName: p.buyerName,
                  buyerPhone: p.buyerPhone,
                  buyerVerified: p.buyerVerified,
                  qtyKg: input.crates * crop.crateKg,
                  buyerRateKg: p.buyerRateKg,
                  marketRateKg: marketRate,
                  distanceKm: p.distanceKm,
                  gstPct: 0,
                  status: 'ordered',
                });
                setOrders((prev) => [ord, ...prev]);
                void syncOrderUpsert(ord).then(applyDbResult);
                setTab('home');
                showToast(
                  lang === 'ta'
                    ? 'ஆர்டர் முகப்பில் வந்தது — உறுதிசெய்!'
                    : 'Ordered! Confirm sale on Home screen.'
                );
              }}
            />
          )}
          {tab === 'profile' && (
            <ProfileTab
              farmer={farmer}
              history={history}
              ledger={ledger}
              lang={lang}
              dbState={dbState}
              dbError={dbError}
              onSyncNow={handleManualDbSync}
              onChangeDistrict={handleChangeDistrict}
              onFeedbackSubmit={handleFeedback}
              onResetFarmer={handleResetFarmer}
            />
          )}
            </>
          )}
        </main>

        {/* Toast Notification */}
        {toast && (
          <div className="absolute bottom-[132px] left-1/2 -translate-x-1/2 z-40 max-w-[390px] w-[calc(100%-32px)] bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow-xl text-center border border-emerald-500/40">
            {toast}
          </div>
        )}

        {/* CONSTANT Frosted Glass 3-Tab Bottom Navigation */}
        <footer className="shrink-0 z-30 glass-footer px-3 pt-2 safe-pb shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
          <nav className="grid grid-cols-3 gap-2">
          {navItems.map((item) => {
            const active =
              item.id === 'more'
                ? showMoreMenu || ['home', 'map', 'match', 'profile'].includes(tab)
                : item.id === 'check'
                ? !showMoreMenu && tab === 'plan'
                : !showMoreMenu && tab === 'market';
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === 'more') {
                    setShowMoreMenu(true);
                  } else if (item.id === 'check') {
                    setShowMoreMenu(false);
                    setViewMode('farmer');
                    setTab('plan');
                  } else {
                    setShowMoreMenu(false);
                    goToTab('market');
                  }
                }}
                className={`relative flex flex-col items-center gap-0.5 py-1.5 rounded-2xl transition ${
                  active
                    ? 'text-[#123526] bg-emerald-100/90'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{item.icon}</span>
                <span className="text-[11px] font-black">{item.label}</span>
                {item.id === 'more' && pendingOrdersCount > 0 && (
                  <span className="absolute top-1 right-6 bg-amber-500 text-white text-[9px] font-black px-1.5 rounded-full">
                    {pendingOrdersCount}
                  </span>
                )}
              </button>
            );
          })}
          </nav>
        </footer>

        {/* Voice Assistant Modal */}
        <VoiceAssistantModal
          open={voiceOpen}
          onClose={() => setVoiceOpen(false)}
          lang={lang}
          currentInput={input}
          districtName={lang === 'ta' ? district.nameTa : district.name}
          rateSource={liveMandi.source}
          onExecuteCommand={handleVoiceCommand}
        />

        {/* Native-Style Location Permission Dialog */}
        <LocationPermissionModal
          open={showLocModal}
          lang={lang}
          locating={locating}
          errorMsg={locError}
          onAllow={handleAllowLocation}
          onDeny={handleDenyLocation}
        />

        {/* Daily / Monthly / Yearly Sales Calendar Modal */}
        {calendarOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-[420px] max-h-[88dvh] overflow-y-auto">
              <SalesCalendarPanel
                ledger={ledger}
                lang={lang}
                onClose={() => setCalendarOpen(false)}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
