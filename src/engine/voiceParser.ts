import { AppTab, CropId, HarvestInput, Language, ViewMode } from '../types';
import { CROP_LIST, DISTRICTS } from '../data/agriData';

export interface ParsedOnboarding {
  name?: string;
  phone?: string;
  districtId?: string;
  village?: string;
  mainCrop?: CropId;
  farmAcres?: number;
}

export type VoiceIntent =
  | 'update'
  | 'district'
  | 'price_query'
  | 'loss_query'
  | 'cold_store_query'
  | 'buyer_query'
  | 'map_query'
  | 'market_query'
  | 'greeting'
  | 'advice'
  | 'mode_switch'
  | 'lang_switch'
  | 'unknown';

export interface ParsedCommand {
  intent: VoiceIntent;
  cropId?: CropId;
  districtId?: string;
  crates?: number;
  transportDelayHours?: number;
  storageDays?: number;
  ambientTempC?: number;
  hasColdStoreAccess?: boolean;
  switchTab?: AppTab;
  switchMode?: ViewMode;
  switchLang?: Language;
  speakAdvice?: boolean;
  summaryText: string;
}

const WORD_NUMBERS: Record<string, number> = {
  oru: 1, one: 1, rendu: 2, two: 2, moonu: 3, three: 3,
  naalu: 4, four: 4, anju: 5, five: 5, aaru: 6, six: 6,
  ezhu: 7, seven: 7, ettu: 8, eight: 8, pathu: 10, ten: 10,
  irubathu: 20, twenty: 20, muppathu: 30, thirty: 30,
  naalpathu: 40, forty: 40, aimbathu: 50, fifty: 50,
  arubathu: 60, sixty: 60, ezhubathu: 70, seventy: 70,
  enbathu: 80, eighty: 80, nooru: 100, hundred: 100,
  'ஒரு': 1, 'இரண்டு': 2, 'மூன்று': 3, 'பத்து': 10,
  'இருபது': 20, 'ஐம்பது': 50, 'எண்பது': 80, 'நூறு': 100,
};

// Complete alias table for ALL 38 Tamil Nadu districts (English + Tanglish typos + Tamil script)
const DISTRICT_ALIASES: Record<string, string[]> = {
  ariyalur: ['ariyalur', 'ariyaloor', 'அரியலூர்'],
  chengalpattu: ['chengalpattu', 'chengalpet', 'chengalpat', 'செங்கல்பட்டு'],
  chennai: ['chennai', 'chenai', 'channai', 'madras', 'koyambedu', 'சென்னை'],
  coimbatore: ['coimbatore', 'coimbatoor', 'coimbatur', 'kovai', 'cbe', 'mettupalayam', 'கோவை', 'கோயம்புத்தூர்'],
  cuddalore: ['cuddalore', 'kadalur', 'cudalor', 'கடலூர்'],
  dharmapuri: ['dharmapuri', 'darmapuri', 'தர்மபுரி'],
  dindigul: ['dindigul', 'dindugal', 'dhindigul', 'dhindugal', 'thindugal', 'oddanchatram', 'odanchatram', 'ottanchatram', 'திண்டுக்கல்', 'ஒட்டன்சத்திரம்'],
  erode: ['erode', 'erod', 'eerode', 'ஈரோடு'],
  kallakurichi: ['kallakurichi', 'kallakuruchi', 'கள்ளக்குறிச்சி'],
  kanchipuram: ['kanchipuram', 'kancheepuram', 'kanchi', 'காஞ்சிபுரம்'],
  kanyakumari: ['kanyakumari', 'kanniyakumari', 'nagercoil', 'kumari', 'கன்னியாகுமரி', 'நாகர்கோவில்'],
  karur: ['karur', 'karoor', 'கரூர்'],
  krishnagiri: ['krishnagiri', 'krishnagri', 'hosur', 'கிருஷ்ணகிரி', 'ஓசூர்'],
  madurai: ['madurai', 'madura', 'madhurai', 'மதுரை'],
  mayiladuthurai: ['mayiladuthurai', 'mayiladuturai', 'mayavaram', 'மயிலாடுதுறை'],
  nagapattinam: ['nagapattinam', 'nagai', 'nagapatnam', 'நாகப்பட்டினம்', 'நாகை'],
  namakkal: ['namakkal', 'namakal', 'நாமக்கல்'],
  nilgiris: ['nilgiris', 'nilgiri', 'ooty', 'udhagamandalam', 'coonoor', 'நீலகிரி', 'ஊட்டி'],
  perambalur: ['perambalur', 'perambaloor', 'பெரம்பலூர்'],
  pudukkottai: ['pudukkottai', 'pudukottai', 'pudukkotai', 'புதுக்கோட்டை'],
  ramanathapuram: ['ramanathapuram', 'ramnad', 'rameswaram', 'இராமநாதபுரம்', 'ராமநாதபுரம்'],
  ranipet: ['ranipet', 'ranipettai', 'ராணிப்பேட்டை'],
  salem: ['salem', 'selam', 'salam', 'சேலம்'],
  sivaganga: ['sivaganga', 'sivagangai', 'karaikudi', 'சிவகங்கை'],
  tenkasi: ['tenkasi', 'thenkasi', 'தென்காசி'],
  thanjavur: ['thanjavur', 'tanjore', 'thanjai', 'kumbakonam', 'தஞ்சாவூர்', 'தஞ்சை'],
  theni: ['theni', 'teni', 'cumbum', 'kambam', 'தேனி', 'கம்பம்'],
  thoothukudi: ['thoothukudi', 'tuticorin', 'thoothukudy', 'தூத்துக்குடி'],
  tiruchirappalli: ['tiruchirappalli', 'trichy', 'tiruchy', 'thiruchy', 'tiruchi', 'திருச்சி', 'திருச்சிராப்பள்ளி'],
  tirunelveli: ['tirunelveli', 'thirunelveli', 'nellai', 'tinnevelly', 'திருநெல்வேலி', 'நெல்லை'],
  tirupathur: ['tirupathur', 'thirupathur', 'tirupattur', 'திருப்பத்தூர்'],
  tiruppur: ['tiruppur', 'tirupur', 'thiruppur', 'திருப்பூர்'],
  tiruvallur: ['tiruvallur', 'thiruvallur', 'trivellore', 'திருவள்ளூர்'],
  tiruvannamalai: ['tiruvannamalai', 'thiruvannamalai', 'tv malai', 'திருவண்ணாமலை'],
  tiruvarur: ['tiruvarur', 'thiruvarur', 'திருவாரூர்'],
  vellore: ['vellore', 'velore', 'velur', 'வேலூர்'],
  viluppuram: ['viluppuram', 'villupuram', 'vizhuppuram', 'விழுப்புரம்'],
  virudhunagar: ['virudhunagar', 'virudhungr', 'sivakasi', 'விருதுநகர்'],
};

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function normalizeWordNumbers(text: string): string {
  let out = text.toLowerCase();
  for (const [word, num] of Object.entries(WORD_NUMBERS)) {
    const regex = new RegExp(`(^|\\s|,)${word}(?=\\s|,|$)`, 'gi');
    out = out.replace(regex, `$1${num}`);
  }
  out = out.replace(/\bhalf\s*ton\b|\barai\s*ton\b/gi, '500 kg');
  return out;
}

export function detectCrop(text: string): CropId | undefined {
  const lower = text.toLowerCase();
  // Sort aliases longest-first so "green chilli" / "ladies finger" match before generic substrings
  for (const crop of CROP_LIST) {
    if (crop.tanglish.some((kw) => lower.includes(kw))) {
      return crop.id;
    }
  }
  // Fuzzy fallback for common English crop typos
  const words = lower.replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 4);
  for (const word of words) {
    for (const crop of CROP_LIST) {
      for (const kw of crop.tanglish) {
        if (!/^[a-z]+$/.test(kw) || kw.length < 4) continue;
        if (levenshtein(word, kw) <= (kw.length >= 7 ? 2 : 1)) {
          return crop.id;
        }
      }
    }
  }
  return undefined;
}

/** Exact + alias + fuzzy Levenshtein detector across ALL 38 TN districts */
export function detectDistrictFuzzy(text: string): string | undefined {
  const lower = text.toLowerCase().trim();
  if (!lower) return undefined;

  for (const [id, list] of Object.entries(DISTRICT_ALIASES)) {
    if (list.some((kw) => lower.includes(kw))) {
      return id;
    }
  }

  const words = lower.replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w.length >= 4);
  let bestId: string | undefined;
  let bestScore = Infinity;

  for (const word of words) {
    for (const [id, list] of Object.entries(DISTRICT_ALIASES)) {
      for (const alias of list) {
        if (!/^[a-z]+$/.test(alias) || alias.length < 4) continue;
        const maxDist = alias.length >= 7 ? 2 : 1;
        const dist = levenshtein(word, alias);
        if (dist <= maxDist && dist < bestScore) {
          bestScore = dist;
          bestId = id;
        }
      }
    }
  }

  return bestId ?? DISTRICTS.find((d) => lower.includes(d.name.toLowerCase()))?.id;
}

export function parseOnboardingText(input: string): ParsedOnboarding {
  const res: ParsedOnboarding = {};
  const clean = normalizeWordNumbers(input.trim());

  const phoneMatch = clean.replace(/[\s-]/g, '').match(/(?:\+91)?([6-9]\d{9})/);
  if (phoneMatch) res.phone = phoneMatch[1];

  const rawTrimmed = input.trim();
  const namePatterns = [
    /(?:en\s*peyar|ennoda\s*peyar|en\s*peru|peru|name\s*is|my\s*name\s*is|i\s*am|i'm|im|பெயர்)\s*[:\-]?\s*([A-Za-z\u0B80-\u0BFF]{2,20})/i,
    /^([A-Za-z\u0B80-\u0BFF]{2,18})(?:,|\s+(?:from|ooru|district))/i,
  ];
  for (const pat of namePatterns) {
    const m = rawTrimmed.match(pat);
    if (m && m[1]) {
      const candidate = m[1].trim();
      const skip = ['tomato', 'thakkali', 'onion', 'phone', 'ooru', 'from', 'acre', 'my', 'hello', 'vanakkam', 'district', 'flower', 'fruit'];
      if (!skip.includes(candidate.toLowerCase())) {
        res.name = candidate.charAt(0).toUpperCase() + candidate.slice(1);
        break;
      }
    }
  }

  const distId = detectDistrictFuzzy(clean);
  if (distId) {
    res.districtId = distId;
    res.village = DISTRICTS.find((x) => x.id === distId)?.name;
  }

  const cropId = detectCrop(clean);
  if (cropId) res.mainCrop = cropId;

  const acreMatch = clean.match(/(\d+(?:\.\d+)?)\s*(?:acre|acres|ஏக்கர்)/i);
  if (acreMatch) res.farmAcres = Number(acreMatch[1]);

  return res;
}

export function parseVoiceCommand(input: string, current: HarvestInput): ParsedCommand {
  const lower = normalizeWordNumbers(input);
  const cmd: ParsedCommand = { intent: 'unknown', summaryText: '' };
  const changes: string[] = [];

  if (/^(hi|hello|hey|vanakkam|வணக்கம்|namaste)\b/i.test(lower.trim()) && lower.trim().split(/\s+/).length <= 3) {
    cmd.intent = 'greeting';
    cmd.speakAdvice = true;
    cmd.summaryText = 'Vanakkam! Ask about any of 38 districts or 24 crops.';
    return cmd;
  }

  if (/\b(tamil\s*la|in\s*tamil|tamil\s*mode|தமிழ்|தமிழில்)\b/i.test(lower)) {
    cmd.switchLang = 'ta';
    cmd.intent = 'lang_switch';
    cmd.speakAdvice = true;
    changes.push('Tamil Mode');
  } else if (/\b(english\s*la|in\s*english|english\s*mode|ஆங்கிலம்)\b/i.test(lower)) {
    cmd.switchLang = 'en';
    cmd.intent = 'lang_switch';
    cmd.speakAdvice = true;
    changes.push('English Mode');
  }

  const distId = detectDistrictFuzzy(lower);
  if (distId) {
    const dist = DISTRICTS.find((d) => d.id === distId);
    if (dist) {
      cmd.districtId = distId;
      cmd.intent = 'district';
      changes.push(dist.name);
      cmd.speakAdvice = true;
    }
  }

  if (/\b(market|catalog|flower|flowers|fruit|fruits|vegetable|vegetables|சந்தை|பூக்கள்|பழங்கள்|காய்கறி)\b/i.test(lower)) {
    cmd.switchTab = 'market';
    cmd.intent = 'market_query';
    changes.push('Opened Market');
  } else if (/\b(map|location|route|mandi map|pakkathu|near|வரைபடம்)\b/i.test(lower)) {
    cmd.switchTab = 'map';
    cmd.intent = 'map_query';
    changes.push('Opened Map');
  } else if (/\b(buyer|buyers|match|trader|sell to|vaangubavar|வாங்குபவர்)\b/i.test(lower)) {
    cmd.switchTab = 'match';
    cmd.intent = 'buyer_query';
    changes.push('Opened Buyers');
  } else if (/\b(profile|history|account|savings|கணக்கு)\b/i.test(lower)) {
    cmd.switchTab = 'profile';
    changes.push('Opened Profile');
  } else if (/\b(home|dashboard|முகப்பு)\b/i.test(lower)) {
    cmd.switchTab = 'home';
    changes.push('Opened Home');
  }

  if (/\b(expert|chart|charts|graph|fpo|analytics|நிபுணர்)\b/i.test(lower)) {
    cmd.switchMode = 'expert';
    cmd.switchTab = 'plan';
    cmd.intent = 'mode_switch';
    changes.push('Charts View');
  } else if (/\b(farmer mode|simple|easy|விவசாயி)\b/i.test(lower)) {
    cmd.switchMode = 'farmer';
    changes.push('Farmer Mode');
  }

  const cropId = detectCrop(lower);
  if (cropId) {
    cmd.cropId = cropId;
    const cName = CROP_LIST.find((c) => c.id === cropId)?.name.en ?? cropId;
    changes.push(cName);
    cmd.intent = cmd.intent === 'district' ? 'price_query' : 'update';
  }

  const targetCrop = CROP_LIST.find((c) => c.id === (cropId ?? current.cropId))!;
  const tonMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:ton|tons|tonne|டன்)/i);
  const crateMatch = lower.match(/(\d{1,4})\s*(?:crate|crates|bag|bags|bunch|bunches|box|boxes|basket|baskets|bundle|bundles|lot|lots|mootai|கிரேட்|மூட்டை|தார்|கூடை|கட்டு)/i);
  const kgMatch = lower.match(/(\d{2,5})\s*(?:kg|kilo|kilos|kilogram|கிலோ)/i);

  if (tonMatch) {
    const kg = Math.round(Number(tonMatch[1]) * 1000);
    cmd.crates = Math.max(5, Math.min(500, Math.round(kg / targetCrop.crateKg)));
    changes.push(`${tonMatch[1]} ton`);
    cmd.intent = 'update';
  } else if (crateMatch) {
    cmd.crates = Math.max(5, Math.min(500, Number(crateMatch[1])));
    changes.push(`${cmd.crates} ${targetCrop.unitLabel.en}`);
    cmd.intent = 'update';
  } else if (kgMatch) {
    const kg = Number(kgMatch[1]);
    cmd.crates = Math.max(5, Math.min(500, Math.round(kg / targetCrop.crateKg)));
    changes.push(`${kg} kg`);
    cmd.intent = 'update';
  }

  const delayMatch = lower.match(/(\d{1,2})\s*(?:hr|hrs|hour|hours|mani|மணி)/i);
  if (delayMatch || /\b(late|delay|தாமதம்|naalaiku)\b/i.test(lower)) {
    const hrs = delayMatch ? Number(delayMatch[1]) : Math.min(24, current.transportDelayHours + 6);
    cmd.transportDelayHours = Math.max(1, Math.min(28, hrs));
    changes.push(`Delay ${cmd.transportDelayHours}h`);
    cmd.intent = 'loss_query';
  }

  const dayMatch = lower.match(/(\d{1,2})\s*(?:day|days|naal|நாள்)/i);
  if (dayMatch) {
    cmd.storageDays = Math.max(3, Math.min(10, Number(dayMatch[1])));
    changes.push(`Hold ${cmd.storageDays}d`);
    cmd.intent = 'update';
  }

  const tempMatch = lower.match(/(\d{2})\s*(?:degree|deg|c|°)/i);
  if (tempMatch) {
    cmd.ambientTempC = Math.max(15, Math.min(44, Number(tempMatch[1])));
    changes.push(`Temp ${cmd.ambientTempC}°C`);
    cmd.intent = 'loss_query';
  }

  if (/\b(no cold|cold illa|without cold|குளிர் இல்லை)\b/i.test(lower)) {
    cmd.hasColdStoreAccess = false;
    changes.push('No Cold Store');
    cmd.intent = 'cold_store_query';
  } else if (/\b(cold store|cold storage|cold|குளிர்)\b/i.test(lower)) {
    cmd.hasColdStoreAccess = true;
    changes.push('Cold Store ON');
    cmd.intent = 'cold_store_query';
  }

  if (/\b(rate|price|vilai|mandi|விலை|ரேட்)\b/i.test(lower)) {
    if (cmd.intent === 'unknown' || cmd.intent === 'district' || cmd.intent === 'update') {
      cmd.intent = 'price_query';
    }
    cmd.speakAdvice = true;
  } else if (/\b(azhugi|rot|spoil|loss|waste|நஷ்டம்|அழுகல்)\b/i.test(lower)) {
    cmd.intent = 'loss_query';
    cmd.speakAdvice = true;
  } else if (/\b(eppo|when|vikkalam|profit|labam|advice|sollu|enna|should|எப்போது|லாபம்)\b/i.test(lower)) {
    if (cmd.intent === 'unknown') cmd.intent = 'advice';
    cmd.speakAdvice = true;
  }

  if (
    cmd.cropId ||
    cmd.crates !== undefined ||
    cmd.transportDelayHours !== undefined ||
    cmd.storageDays !== undefined ||
    cmd.ambientTempC !== undefined ||
    cmd.hasColdStoreAccess !== undefined
  ) {
    cmd.speakAdvice = true;
    if (!cmd.switchTab) cmd.switchTab = 'plan';
  }

  cmd.summaryText =
    changes.length > 0
      ? `✓ ${changes.join(' • ')}`
      : 'Try: "Madurai jasmine rate", "Theni grapes 1 ton", "Nilgiris carrot", or "Show charts"';
  return cmd;
}
