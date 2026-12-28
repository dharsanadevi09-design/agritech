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

export interface ParsedCommand {
  cropId?: CropId;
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
  oru: 1,
  one: 1,
  rendu: 2,
  two: 2,
  moonu: 3,
  three: 3,
  naalu: 4,
  four: 4,
  anju: 5,
  five: 5,
  aaru: 6,
  six: 6,
  ezhu: 7,
  seven: 7,
  ettu: 8,
  eight: 8,
  pathu: 10,
  ten: 10,
  irubathu: 20,
  twenty: 20,
  muppathu: 30,
  thirty: 30,
  naalpathu: 40,
  forty: 40,
  aimbathu: 50,
  fifty: 50,
  arubathu: 60,
  sixty: 60,
  ezhubathu: 70,
  seventy: 70,
  enbathu: 80,
  eighty: 80,
  nooru: 100,
  hundred: 100,
  'ஒரு': 1,
  'இரண்டு': 2,
  'மூன்று': 3,
  'பத்து': 10,
  'இருபது': 20,
  'ஐம்பது': 50,
  'எண்பது': 80,
  'நூறு': 100,
};

function normalizeWordNumbers(text: string): string {
  let out = text.toLowerCase();
  for (const [word, num] of Object.entries(WORD_NUMBERS)) {
    const regex = new RegExp(`(^|\\s|,)${word}(?=\\s|,|$)`, 'gi');
    out = out.replace(regex, `$1${num}`);
  }
  out = out.replace(/\bhalf\s*ton\b|\barai\s*ton\b/gi, '500 kg');
  return out;
}

function detectCrop(text: string): CropId | undefined {
  const lower = text.toLowerCase();
  for (const crop of CROP_LIST) {
    if (crop.tanglish.some((kw) => lower.includes(kw))) {
      return crop.id;
    }
  }
  return undefined;
}

function detectDistrict(text: string): string | undefined {
  const lower = text.toLowerCase();
  const aliases: Record<string, string[]> = {
    dindigul: ['dindigul', 'dindugal', 'திண்டுக்கல்'],
    oddanchatram: ['oddanchatram', 'odanchatram', 'ottanchatram', 'ஒட்டன்சத்திரம்'],
    madurai: ['madurai', 'மதுரை'],
    coimbatore: ['coimbatore', 'kovai', 'cbe', 'கோவை', 'கோயம்புத்தூர்'],
    erode: ['erode', 'ஈரோடு'],
    chennai: ['chennai', 'madras', 'koyambedu', 'சென்னை'],
  };
  for (const [id, list] of Object.entries(aliases)) {
    if (list.some((kw) => lower.includes(kw))) return id;
  }
  return DISTRICTS.find((d) => lower.includes(d.name.toLowerCase()))?.id;
}

/**
 * Extracts Name, Phone, District/Village, Crop & Acres from natural
 * English / Tanglish / Tamil speech or text during onboarding.
 */
export function parseOnboardingText(input: string): ParsedOnboarding {
  const res: ParsedOnboarding = {};
  const clean = normalizeWordNumbers(input.trim());

  // Phone: 10 digits (allowing spaces/dashes)
  const phoneMatch = clean.replace(/[\s-]/g, '').match(/(?:\+91)?([6-9]\d{9})/);
  if (phoneMatch) {
    res.phone = phoneMatch[1];
  }

  // Name extraction patterns (English + Tanglish + Tamil)
  const rawTrimmed = input.trim();
  const namePatterns = [
    /(?:en\s*peyar|ennoda\s*peyar|en\s*peru|peru|name\s*is|my\s*name\s*is|i\s*am|i'm|im|பெயர்)\s*[:\-]?\s*([A-Za-z\u0B80-\u0BFF]{2,20})/i,
    /^([A-Za-z\u0B80-\u0BFF]{2,18})(?:,|\s+(?:from|ooru|dindigul|madurai|coimbatore|erode|chennai|oddanchatram))/i,
  ];
  for (const pat of namePatterns) {
    const m = rawTrimmed.match(pat);
    if (m && m[1]) {
      const candidate = m[1].trim();
      const skipWords = ['tomato', 'thakkali', 'onion', 'phone', 'ooru', 'from', 'acre', 'my', 'hello', 'vanakkam'];
      if (!skipWords.includes(candidate.toLowerCase())) {
        res.name = candidate.charAt(0).toUpperCase() + candidate.slice(1);
        break;
      }
    }
  }

  const distId = detectDistrict(clean);
  if (distId) {
    res.districtId = distId;
    const d = DISTRICTS.find((x) => x.id === distId);
    if (d) res.village = d.name;
  }

  const cropId = detectCrop(clean);
  if (cropId) res.mainCrop = cropId;

  const acreMatch = clean.match(/(\d+(?:\.\d+)?)\s*(?:acre|acres|ஏக்கர்)/i);
  if (acreMatch) {
    res.farmAcres = Number(acreMatch[1]);
  }

  return res;
}

/**
 * Parses natural voice/text commands inside the main app:
 * English, Tanglish & Tamil (including number words & tons).
 */
export function parseVoiceCommand(input: string, current: HarvestInput): ParsedCommand {
  const lower = normalizeWordNumbers(input);
  const cmd: ParsedCommand = { summaryText: '' };
  const changes: string[] = [];

  // Voice language switching
  if (/\b(tamil\s*la|in\s*tamil|tamil\s*mode|தமிழ்|தமிழில்)\b/i.test(lower)) {
    cmd.switchLang = 'ta';
    cmd.speakAdvice = true;
    changes.push('Tamil Mode');
  } else if (/\b(english\s*la|in\s*english|english\s*mode|ஆங்கிலம்)\b/i.test(lower)) {
    cmd.switchLang = 'en';
    cmd.speakAdvice = true;
    changes.push('English Mode');
  }

  // Navigation intents
  if (/\b(map|location|route|mandi map|pakkathu|near|வரைபடம்)\b/i.test(lower)) {
    cmd.switchTab = 'map';
    changes.push('Opened Map');
  } else if (/\b(buyer|buyers|match|trader|sell to|vaangubavar|வாங்குபவர்)\b/i.test(lower)) {
    cmd.switchTab = 'match';
    changes.push('Opened Buyers');
  } else if (/\b(profile|history|account|savings|கணக்கு)\b/i.test(lower)) {
    cmd.switchTab = 'profile';
    changes.push('Opened Profile');
  } else if (/\b(home|dashboard|முகப்பு)\b/i.test(lower)) {
    cmd.switchTab = 'home';
    changes.push('Opened Home');
  }

  // View mode switch
  if (/\b(expert|chart|charts|graph|fpo|analytics|நிபுணர்)\b/i.test(lower)) {
    cmd.switchMode = 'expert';
    cmd.switchTab = 'plan';
    changes.push('Expert Charts Mode');
  } else if (/\b(farmer mode|simple|easy|விவசாயி)\b/i.test(lower)) {
    cmd.switchMode = 'farmer';
    changes.push('Simple Farmer Mode');
  }

  // Crop detection
  const cropId = detectCrop(lower);
  if (cropId) {
    cmd.cropId = cropId;
    const cName = CROP_LIST.find((c) => c.id === cropId)?.name.en ?? cropId;
    changes.push(cName);
  }

  // Quantities: tons, crates/bags/bunches, or kg
  const targetCrop = CROP_LIST.find((c) => c.id === (cropId ?? current.cropId))!;
  const tonMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:ton|tons|tonne|டன்)/i);
  const crateMatch = lower.match(/(\d{1,4})\s*(?:crate|crates|bag|bags|bunch|bunches|box|boxes|mootai|கிரேட்|மூட்டை|தார்)/i);
  const kgMatch = lower.match(/(\d{2,5})\s*(?:kg|kilo|kilos|kilogram|கிலோ)/i);

  if (tonMatch) {
    const kg = Math.round(Number(tonMatch[1]) * 1000);
    cmd.crates = Math.max(5, Math.min(500, Math.round(kg / targetCrop.crateKg)));
    changes.push(`${tonMatch[1]} ton (~${cmd.crates} ${targetCrop.unitLabel.en})`);
  } else if (crateMatch) {
    cmd.crates = Math.max(5, Math.min(500, Number(crateMatch[1])));
    changes.push(`${cmd.crates} ${targetCrop.unitLabel.en}`);
  } else if (kgMatch) {
    const kg = Number(kgMatch[1]);
    cmd.crates = Math.max(5, Math.min(500, Math.round(kg / targetCrop.crateKg)));
    changes.push(`${kg} kg (${cmd.crates} ${targetCrop.unitLabel.en})`);
  }

  // Delay hours
  const delayMatch = lower.match(/(\d{1,2})\s*(?:hr|hrs|hour|hours|mani|மணி)/i);
  if (delayMatch || /\b(late|delay|தாமதம்|naalaiku)\b/i.test(lower)) {
    const hrs = delayMatch ? Number(delayMatch[1]) : Math.min(24, current.transportDelayHours + 6);
    cmd.transportDelayHours = Math.max(1, Math.min(28, hrs));
    changes.push(`Delay ${cmd.transportDelayHours}h`);
  }

  // Storage days
  const dayMatch = lower.match(/(\d{1,2})\s*(?:day|days|naal|நாள்)/i);
  if (dayMatch) {
    cmd.storageDays = Math.max(3, Math.min(10, Number(dayMatch[1])));
    changes.push(`Hold ${cmd.storageDays}d`);
  }

  // Temperature
  const tempMatch = lower.match(/(\d{2})\s*(?:degree|deg|c|°)/i);
  if (tempMatch) {
    cmd.ambientTempC = Math.max(18, Math.min(44, Number(tempMatch[1])));
    changes.push(`Temp ${cmd.ambientTempC}°C`);
  }

  // Cold storage availability
  if (/\b(no cold|cold illa|without cold|குளிர் இல்லை)\b/i.test(lower)) {
    cmd.hasColdStoreAccess = false;
    changes.push('No Cold Store');
  } else if (/\b(cold store|cold storage|cold|குளிர்)\b/i.test(lower)) {
    cmd.hasColdStoreAccess = true;
    changes.push('Cold Store ON');
  }

  // Advice / profit / rate inquiry -> speak result aloud!
  if (
    /\b(eppo|when|vikkalam|rate|price|profit|labam|azhugi|rot|loss|advice|sollu|enna|should|எப்போது|விலை|லாபம்)\b/i.test(
      lower
    )
  ) {
    cmd.speakAdvice = true;
    if (!cmd.switchTab) cmd.switchTab = 'plan';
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
      : 'Try: "nooru crate thakkali", "1 ton onion", "tamil la sollu", or "show map"';
  return cmd;
}
