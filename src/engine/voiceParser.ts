import { AppTab, CropId, HarvestInput, ViewMode } from '../types';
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
  summaryText: string;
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
  const clean = input.trim();

  // Phone: 10 digits (allowing spaces/dashes)
  const phoneMatch = clean.replace(/[\s-]/g, '').match(/(?:\+91)?([6-9]\d{9})/);
  if (phoneMatch) {
    res.phone = phoneMatch[1];
  }

  // Name extraction patterns (English + Tanglish + Tamil)
  const namePatterns = [
    /(?:en\s*peyar|ennoda\s*peyar|en\s*peru|peru|name\s*is|my\s*name\s*is|i\s*am|im|பெயர்)\s*[:\-]?\s*([A-Za-z\u0B80-\u0BFF]{2,20})/i,
    /^([A-Z][a-z]{2,18})(?:,|\s+(?:from|ooru|dindigul|madurai|coimbatore|erode|chennai|oddanchatram))/i,
  ];
  for (const pat of namePatterns) {
    const m = clean.match(pat);
    if (m && m[1]) {
      const candidate = m[1].trim();
      const skipWords = ['tomato', 'thakkali', 'onion', 'phone', 'ooru', 'from', 'acre', 'my'];
      if (!skipWords.includes(candidate.toLowerCase())) {
        res.name = candidate.charAt(0).toUpperCase() + candidate.slice(1);
        break;
      }
    }
  }

  // District
  const distId = detectDistrict(clean);
  if (distId) {
    res.districtId = distId;
    const d = DISTRICTS.find((x) => x.id === distId);
    if (d) res.village = d.name;
  }

  // Crop
  const cropId = detectCrop(clean);
  if (cropId) res.mainCrop = cropId;

  // Acres
  const acreMatch = clean.match(/(\d+(?:\.\d+)?)\s*(?:acre|acres|ஏக்கர்)/i);
  if (acreMatch) {
    res.farmAcres = Number(acreMatch[1]);
  }

  return res;
}

/**
 * Parses natural voice/text queries inside the main app:
 * e.g. "80 crate tomato, 12 hour delay" or "6 hours late aana?" or "show map"
 */
export function parseVoiceCommand(input: string, current: HarvestInput): ParsedCommand {
  const lower = input.toLowerCase();
  const cmd: ParsedCommand = { summaryText: '' };
  const changes: string[] = [];

  // Navigation intents
  if (/\b(map|location|route|mandi map|வரைபடம்)\b/i.test(lower)) {
    cmd.switchTab = 'map';
    changes.push('Opened Map');
  } else if (/\b(buyer|buyers|match|trader|sell to|வாங்குபவர்)\b/i.test(lower)) {
    cmd.switchTab = 'match';
    changes.push('Opened Buyers');
  } else if (/\b(profile|history|account|கணக்கு)\b/i.test(lower)) {
    cmd.switchTab = 'profile';
    changes.push('Opened Profile');
  } else if (/\b(home|dashboard|முகப்பு)\b/i.test(lower)) {
    cmd.switchTab = 'home';
    changes.push('Opened Home');
  }

  // View mode switch
  if (/\b(expert|chart|graph|fpo|நிபுணர்)\b/i.test(lower)) {
    cmd.switchMode = 'expert';
    cmd.switchTab = 'plan';
    changes.push('Switched to Expert Mode');
  } else if (/\b(farmer mode|simple|விவசாயி)\b/i.test(lower)) {
    cmd.switchMode = 'farmer';
    changes.push('Switched to Farmer Mode');
  }

  // Crop
  const cropId = detectCrop(lower);
  if (cropId) {
    cmd.cropId = cropId;
    changes.push(`Crop: ${cropId}`);
  }

  // Crates / bags / kg
  const crateMatch = lower.match(/(\d{1,4})\s*(?:crate|crates|bag|bags|bunch|bunches|box|boxes|கிரேட்|மூட்டை)/i);
  const kgMatch = lower.match(/(\d{2,5})\s*(?:kg|kilo|kilos|kilogram|கிலோ)/i);
  if (crateMatch) {
    cmd.crates = Math.max(5, Math.min(500, Number(crateMatch[1])));
    changes.push(`${cmd.crates} crates`);
  } else if (kgMatch) {
    const kg = Number(kgMatch[1]);
    const targetCrop = CROP_LIST.find((c) => c.id === (cropId ?? current.cropId))!;
    cmd.crates = Math.max(5, Math.min(500, Math.round(kg / targetCrop.crateKg)));
    changes.push(`~${kg} kg (${cmd.crates} crates)`);
  }

  // Delay hours
  const delayMatch = lower.match(/(\d{1,2})\s*(?:hr|hrs|hour|hours|mani|மணி)/i);
  if (delayMatch || /\b(late|delay|தாமதம்)\b/i.test(lower)) {
    const hrs = delayMatch ? Number(delayMatch[1]) : Math.min(24, current.transportDelayHours + 6);
    cmd.transportDelayHours = Math.max(1, Math.min(28, hrs));
    changes.push(`Delay: ${cmd.transportDelayHours}h`);
  }

  // Storage days
  const dayMatch = lower.match(/(\d{1,2})\s*(?:day|days|naal|நாள்)/i);
  if (dayMatch) {
    cmd.storageDays = Math.max(3, Math.min(10, Number(dayMatch[1])));
    changes.push(`Hold: ${cmd.storageDays} days`);
  }

  // Temperature
  const tempMatch = lower.match(/(\d{2})\s*(?:degree|deg|c|°)/i);
  if (tempMatch) {
    cmd.ambientTempC = Math.max(18, Math.min(44, Number(tempMatch[1])));
    changes.push(`Temp: ${cmd.ambientTempC}°C`);
  }

  // Cold storage availability
  if (/\b(no cold|cold illa|without cold)\b/i.test(lower)) {
    cmd.hasColdStoreAccess = false;
    changes.push('No cold store');
  } else if (/\b(cold store|cold storage|குளிர்)\b/i.test(lower)) {
    cmd.hasColdStoreAccess = true;
    changes.push('Cold store ON');
  }

  if (
    cmd.cropId ||
    cmd.crates !== undefined ||
    cmd.transportDelayHours !== undefined ||
    cmd.storageDays !== undefined ||
    cmd.ambientTempC !== undefined ||
    cmd.hasColdStoreAccess !== undefined
  ) {
    if (!cmd.switchTab) cmd.switchTab = 'plan';
  }

  cmd.summaryText =
    changes.length > 0
      ? `Updated: ${changes.join(' • ')}`
      : 'Try: "80 crate tomato, 12 hour delay" or "show map"';
  return cmd;
}
