import { BuyerTrustReport, MarketNode } from '../types';

/**
 * AI Buyer Trust & Fraud-Risk Scoring Engine
 * Detects suspicious / potentially fake buyers using price-anomaly checks,
 * verification status, farmer rating history, phone validity & registry presence.
 */
export function analyzeBuyerTrust(
  node: MarketNode,
  baselineLocalPriceKg: number
): BuyerTrustReport {
  const checks: BuyerTrustReport['checks'] = [];
  let score = 100;

  // 1. Verification / APMC / FPO Registry Check
  if (node.verified) {
    checks.push({
      label: { en: 'Registry & KYC', ta: 'பதிவு & KYC' },
      passed: true,
      detail: { en: 'Verified business / FPO ID', ta: 'சரிபார்க்கப்பட்ட வணிகம் / FPO' },
    });
  } else {
    score -= 36;
    checks.push({
      label: { en: 'Registry & KYC', ta: 'பதிவு & KYC' },
      passed: false,
      detail: { en: 'No GST / APMC / FPO record found', ta: 'GST / APMC பதிவு இல்லை' },
    });
  }

  // 2. Price Anomaly ("Too Good To Be True") Scam Check
  const offered = node.pricePerKg ?? baselineLocalPriceKg;
  const premiumPct =
    baselineLocalPriceKg > 0
      ? Math.round(((offered - baselineLocalPriceKg) / baselineLocalPriceKg) * 100)
      : 0;

  if (premiumPct > 40) {
    score -= 34;
    checks.push({
      label: { en: 'Price Reality Check', ta: 'விலை உண்மை சோதனை' },
      passed: false,
      detail: {
        en: `Suspiciously high (+${premiumPct}% above mandi!)`,
        ta: `சந்தேகத்திற்குரிய அதிக விலை (+${premiumPct}%!)`,
      },
    });
  } else if (premiumPct < -28) {
    score -= 18;
    checks.push({
      label: { en: 'Price Reality Check', ta: 'விலை உண்மை சோதனை' },
      passed: false,
      detail: {
        en: `Unusually low (${premiumPct}% below mandi)`,
        ta: `மிகக் குறைவான விலை (${premiumPct}%)`,
      },
    });
  } else {
    checks.push({
      label: { en: 'Price Reality Check', ta: 'விலை உண்மை சோதனை' },
      passed: true,
      detail: {
        en: `Realistic rate (${premiumPct >= 0 ? '+' : ''}${premiumPct}% vs mandi)`,
        ta: `நியாயமான விலை (${premiumPct >= 0 ? '+' : ''}${premiumPct}%)`,
      },
    });
  }

  // 3. Farmer Rating & History Check
  if (node.rating >= 4.0) {
    checks.push({
      label: { en: 'Farmer Reviews', ta: 'விவசாயிகள் மதிப்பீடு' },
      passed: true,
      detail: { en: `${node.rating}★ trusted history`, ta: `${node.rating}★ நம்பகமான வரலாறு` },
    });
  } else {
    score -= 24;
    checks.push({
      label: { en: 'Farmer Reviews', ta: 'விவசாயிகள் மதிப்பீடு' },
      passed: false,
      detail: { en: `Low rating (${node.rating}★) / complaints`, ta: `குறைந்த மதிப்பீடு (${node.rating}★)` },
    });
  }

  // 4. Phone Pattern Check
  const digits = node.phone.replace(/\D/g, '').slice(-10);
  const validPhone = /^[6-9]\d{9}$/.test(digits) && !/(\d)\1{5,}/.test(digits);
  if (validPhone) {
    checks.push({
      label: { en: 'Phone Format', ta: 'போன் சரிபார்ப்பு' },
      passed: true,
      detail: { en: 'Active Indian mobile line', ta: 'செல்லுபடியாகும் எண்' },
    });
  } else {
    score -= 16;
    checks.push({
      label: { en: 'Phone Format', ta: 'போன் சரிபார்ப்பு' },
      passed: false,
      detail: { en: 'Unusual / repeated digits detected', ta: 'சந்தேகத்திற்குரிய எண்' },
    });
  }

  const finalScore = Math.max(8, Math.min(99, score));
  const verdict: BuyerTrustReport['verdict'] =
    finalScore >= 75 ? 'real' : finalScore >= 48 ? 'caution' : 'suspicious';

  const badgeLabel =
    verdict === 'real'
      ? { en: 'Verified Real', ta: 'நம்பகமானவர்' }
      : verdict === 'caution'
      ? { en: 'Verify First', ta: 'சரிபார்க்கவும்' }
      : { en: 'Fake / Scam Risk', ta: 'போலி / மோசடி அபாயம்' };

  const warningText =
    verdict === 'suspicious'
      ? {
          en: 'AI Fraud Alert: High scam probability! Never pay advance commission or ship produce without verified payment.',
          ta: 'AI மோசடி எச்சரிக்கை: முன்பணம்/கமிஷன் செலுத்த வேண்டாம். உறுதி செய்யாமல் பொருளை அனுப்ப வேண்டாம்!',
        }
      : verdict === 'caution'
      ? {
          en: 'Confirm GST/APMC receipt & cash/UPI settlement before loading crates.',
          ta: 'பொருட்களை ஏற்றும் முன் GST/UPI பணத்தை உறுதி செய்யுங்கள்.',
        }
      : undefined;

  return { trustScore: finalScore, verdict, badgeLabel, checks, warningText };
}

/** Quick AI Scam Check tool for any unknown buyer's phone & offered price */
export function checkUnknownBuyer(
  phoneInput: string,
  offeredPriceKg: number,
  baselinePriceKg: number,
  claimsAdvanceFee: boolean
): BuyerTrustReport {
  const digits = phoneInput.replace(/\D/g, '').slice(-10);
  const fakeNode: MarketNode = {
    id: 'check-unknown',
    name: 'Unknown Buyer',
    type: 'buyer',
    lat: 0,
    lng: 0,
    distanceKm: 20,
    travelHours: 1,
    verified: false,
    rating: claimsAdvanceFee ? 1.8 : 3.2,
    phone: digits || '0000000000',
    pricePerKg: offeredPriceKg,
    cropsAccepted: [],
    routeRisk: 'medium',
  };
  const base = analyzeBuyerTrust(fakeNode, baselinePriceKg);
  if (claimsAdvanceFee) {
    base.trustScore = Math.max(5, base.trustScore - 35);
    base.verdict = 'suspicious';
    base.badgeLabel = { en: 'High Scam Alert!', ta: 'அதிக மோசடி அபாயம்!' };
    base.checks.unshift({
      label: { en: 'Advance Fee Demand', ta: 'முன்பண கோரிக்கை' },
      passed: false,
      detail: {
        en: 'Legit buyers NEVER ask farmers for advance fees!',
        ta: 'உண்மையான வாங்குபவர்கள் முன்பணம் கேட்க மாட்டார்கள்!',
      },
    });
    base.warningText = {
      en: 'STOP! Asking farmers for advance registration/transport fees is a #1 fake-buyer scam. Block & choose verified buyers below.',
      ta: 'நிறுத்துங்கள்! விவசாயிகளிடம் முன்பணம் கேட்பது முக்கிய மோசடி. நம்பகமான வாங்குபவர்களை மட்டும் தேர்வு செய்யுங்கள்!',
    };
  }
  return base;
}
