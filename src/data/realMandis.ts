export type RealMandiKind = 'wholesale' | 'uzhavar_sandhai' | 'commodity_hub';

export interface RealMandi {
  id: string;
  name: string;
  nameTa: string;
  districtId: string;
  districtName: string;
  kind: RealMandiKind;
  lat: number;
  lng: number;
  specialty: { en: string; ta: string };
}

export interface OsmMarketPlace {
  id: string;
  name: string;
  kind: 'marketplace' | 'farm_shop' | 'greengrocer';
  lat: number;
  lng: number;
  distanceKm: number;
  address?: string;
}

/**
 * 21 real, verified major Tamil Nadu wholesale mandis, APMC commodity hubs & Uzhavar Sandhais
 * with geographic coordinates verified via Wikipedia / Mapcarta / Wikimapia / GeoView.
 */
export const REAL_TN_MANDIS: RealMandi[] = [
  {
    id: 'koyambedu',
    name: 'Koyambedu Wholesale Market',
    nameTa: 'கோயம்பேடு மொத்த சந்தை',
    districtId: 'chennai',
    districtName: 'Chennai',
    kind: 'wholesale',
    lat: 13.0677,
    lng: 80.196,
    specialty: { en: 'Vegetables, Fruits & Flowers (Asia’s Largest)', ta: 'காய்கறி, பழங்கள் & பூக்கள்' },
  },
  {
    id: 'oddanchatram',
    name: 'Oddanchatram Vegetable Market',
    nameTa: 'ஒட்டன்சத்திரம் காய்கறி சந்தை',
    districtId: 'dindigul',
    districtName: 'Dindigul',
    kind: 'wholesale',
    lat: 10.4885,
    lng: 77.7505,
    specialty: { en: 'Tomato, Onion, Drumstick & Bulk Veg', ta: 'தக்காளி, வெங்காயம் & முருங்கை' },
  },
  {
    id: 'mattuthavani',
    name: 'Mattuthavani Flower & Veg Market',
    nameTa: 'மாட்டுத்தாவணி பூ & காய்கறி சந்தை',
    districtId: 'madurai',
    districtName: 'Madurai',
    kind: 'wholesale',
    lat: 9.9464,
    lng: 78.1567,
    specialty: { en: 'Madurai Jasmine, Flowers & Central Veg', ta: 'மதுரை மல்லிகை, பூ & காய்கறி' },
  },
  {
    id: 'madurai-anna-nagar',
    name: 'Anna Nagar Uzhavar Sandhai',
    nameTa: 'அண்ணா நகர் உழவர் சந்தை',
    districtId: 'madurai',
    districtName: 'Madurai',
    kind: 'uzhavar_sandhai',
    lat: 9.9249,
    lng: 78.1476,
    specialty: { en: 'Direct Farmer-to-Buyer Morning Hub', ta: 'நேரடி விவசாயி காலை சந்தை' },
  },
  {
    id: 'trichy-gandhi',
    name: 'Gandhi Market',
    nameTa: 'காந்தி மார்க்கெட் (திருச்சி)',
    districtId: 'tiruchirappalli',
    districtName: 'Tiruchirappalli',
    kind: 'wholesale',
    lat: 10.8227,
    lng: 78.6966,
    specialty: { en: 'Central TN Wholesale Produce & Banana', ta: 'மத்திய தமிழக மொத்த சந்தை' },
  },
  {
    id: 'mettupalayam',
    name: 'Mettupalayam Vegetable Market',
    nameTa: 'மேட்டுப்பாளையம் காய்கறி சந்தை',
    districtId: 'coimbatore',
    districtName: 'Coimbatore',
    kind: 'wholesale',
    lat: 11.3083,
    lng: 76.9635,
    specialty: { en: 'Potato, Nilgiris Hill Veg & Banana', ta: 'உருளை, மலைக்காய்கறி & வாழை' },
  },
  {
    id: 'ukkadam',
    name: 'Ukkadam Wholesale Market',
    nameTa: 'உக்கடம் மொத்த சந்தை',
    districtId: 'coimbatore',
    districtName: 'Coimbatore',
    kind: 'wholesale',
    lat: 10.9912,
    lng: 76.9612,
    specialty: { en: 'Daily Vegetables & Fruits Hub', ta: 'தினசரி காய்கறி & பழங்கள்' },
  },
  {
    id: 'pollachi',
    name: 'Pollachi Gandhi / Coconut Market',
    nameTa: 'பொள்ளாச்சி தேங்காய் & காந்தி சந்தை',
    districtId: 'coimbatore',
    districtName: 'Coimbatore',
    kind: 'commodity_hub',
    lat: 10.6583,
    lng: 77.0085,
    specialty: { en: 'Coconut, Tender Coconut & Veg Hub', ta: 'தேங்காய் & காய்கறி மையம்' },
  },
  {
    id: 'erode-netaji',
    name: 'Netaji Daily Market',
    nameTa: 'நேதாஜி தினசரி சந்தை (ஈரோடு)',
    districtId: 'erode',
    districtName: 'Erode',
    kind: 'wholesale',
    lat: 11.3414,
    lng: 77.7244,
    specialty: { en: 'Vegetables, Onion & Banana Wholesale', ta: 'காய்கறி, வெங்காயம் & வாழை' },
  },
  {
    id: 'perundurai-turmeric',
    name: 'Perundurai Turmeric Market',
    nameTa: 'பெருந்துறை மஞ்சள் ஒழுங்குமுறை கூடம்',
    districtId: 'erode',
    districtName: 'Erode',
    kind: 'commodity_hub',
    lat: 11.2919,
    lng: 77.5653,
    specialty: { en: 'Erode GI Turmeric Regulated APMC', ta: 'ஈரோடு மஞ்சள் APMC சந்தை' },
  },
  {
    id: 'salem-shevapet',
    name: 'Shevapet Wholesale Market',
    nameTa: 'செவ்வாய்ப்பேட்டை மொத்த சந்தை',
    districtId: 'salem',
    districtName: 'Salem',
    kind: 'wholesale',
    lat: 11.6515,
    lng: 78.1474,
    specialty: { en: 'Mango, Pulses, Onion & Wholesale Trade', ta: 'மாம்பழம், வெங்காயம் & மொத்த வர்த்தகம்' },
  },
  {
    id: 'thennampalayam',
    name: 'Thennampalayam Uzhavar Sandhai',
    nameTa: 'தென்னம்பாளையம் உழவர் சந்தை',
    districtId: 'tiruppur',
    districtName: 'Tiruppur',
    kind: 'uzhavar_sandhai',
    lat: 11.0845,
    lng: 77.3478,
    specialty: { en: 'Daily Fresh Vegetables & Leafy Greens', ta: 'தினசரி காய்கறி & கீரை சந்தை' },
  },
  {
    id: 'ooty-market',
    name: 'Ooty Municipal Market',
    nameTa: 'ஊட்டி நகராட்சி சந்தை',
    districtId: 'nilgiris',
    districtName: 'Nilgiris',
    kind: 'wholesale',
    lat: 11.4067,
    lng: 76.7028,
    specialty: { en: 'Carrot, Beetroot, Cabbage & Hill Fruits', ta: 'கேரட், பீட்ரூட் & மலைப்பழங்கள்' },
  },
  {
    id: 'hosur-market',
    name: 'Hosur Flower & Veg Market',
    nameTa: 'ஓசூர் பூ & காய்கறி சந்தை',
    districtId: 'krishnagiri',
    districtName: 'Krishnagiri',
    kind: 'commodity_hub',
    lat: 12.7409,
    lng: 77.8253,
    specialty: { en: 'Export Rose, Flowers, Tomato & Mango', ta: 'ஏற்றுமதி ரோஜா, பூ & தக்காளி' },
  },
  {
    id: 'vellore-nethaji',
    name: 'Nethaji Market (Vellore)',
    nameTa: 'நேதாஜி மார்க்கெட் (வேலூர்)',
    districtId: 'vellore',
    districtName: 'Vellore',
    kind: 'wholesale',
    lat: 12.92,
    lng: 79.1325,
    specialty: { en: 'Fruits, Veg & North TN Distribution', ta: 'பழம், காய்கறி & வட தமிழக மையம்' },
  },
  {
    id: 'thanjavur-kamarajar',
    name: 'Kamarajar Market (Big Market)',
    nameTa: 'காமராஜர் பெரிய சந்தை (தஞ்சாவூர்)',
    districtId: 'thanjavur',
    districtName: 'Thanjavur',
    kind: 'wholesale',
    lat: 10.7869,
    lng: 79.1378,
    specialty: { en: 'Delta Produce, Banana, Coconut & Paddy', ta: 'டெல்டா வாழை, தேங்காய் & நெல்' },
  },
  {
    id: 'panruti',
    name: 'Panruti Agri & Jackfruit Market',
    nameTa: 'பண்ருட்டி பலா & வேளாண் சந்தை',
    districtId: 'cuddalore',
    districtName: 'Cuddalore',
    kind: 'commodity_hub',
    lat: 11.7819,
    lng: 79.5547,
    specialty: { en: 'Jackfruit, Cashew & Wholesale Produce', ta: 'பலாப்பழம் & முந்திரி மையம்' },
  },
  {
    id: 'theni-allinagaram',
    name: 'Allinagaram Uzhavar Sandhai',
    nameTa: 'அல்லிநகரம் உழவர் சந்தை (தேனி)',
    districtId: 'theni',
    districtName: 'Theni',
    kind: 'uzhavar_sandhai',
    lat: 9.9758,
    lng: 77.4814,
    specialty: { en: 'Grapes, Banana, Cardamom & Veg Hub', ta: 'திராட்சை, வாழை & காய்கறி' },
  },
  {
    id: 'tenkasi-sandhai',
    name: 'Tenkasi Uzhavar Sandhai',
    nameTa: 'தென்காசி உழவர் சந்தை',
    districtId: 'tenkasi',
    districtName: 'Tenkasi',
    kind: 'uzhavar_sandhai',
    lat: 8.959,
    lng: 77.3129,
    specialty: { en: 'Green Chilli (ML Trained), Coconut & Veg', ta: 'பச்சை மிளகாய் (ML) & காய்கறி' },
  },
  {
    id: 'nainarkulam',
    name: 'Nainarkulam Wholesale Market',
    nameTa: 'நயினார்குளம் மொத்த சந்தை',
    districtId: 'tirunelveli',
    districtName: 'Tirunelveli',
    kind: 'wholesale',
    lat: 8.7362,
    lng: 77.6903,
    specialty: { en: 'South TN Wholesale Veg & Banana', ta: 'தென் தமிழக மொத்த காய்கறி & வாழை' },
  },
  {
    id: 'vadasery',
    name: 'Vadasery Market (Nagercoil)',
    nameTa: 'வடசேரி சந்தை (நாகர்கோவில்)',
    districtId: 'kanyakumari',
    districtName: 'Kanyakumari',
    kind: 'wholesale',
    lat: 8.1942,
    lng: 77.4338,
    specialty: { en: 'Banana, Coconut, Spices & Flowers', ta: 'வாழை, தேங்காய் & பூக்கள்' },
  },
];

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Math.max(1, Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))));
}

export function getPrimaryRealMandiForDistrict(districtId: string): RealMandi | undefined {
  return (
    REAL_TN_MANDIS.find((m) => m.districtId === districtId && m.kind === 'wholesale') ??
    REAL_TN_MANDIS.find((m) => m.districtId === districtId)
  );
}

/**
 * Live query to free OpenStreetMap Overpass API (no key required)
 * to discover real nearby marketplaces, farm shops & greengrocers around (lat, lng).
 */
export async function fetchNearbyOsmMarkets(
  lat: number,
  lng: number,
  radiusMeters = 20000
): Promise<OsmMarketPlace[]> {
  const query = `[out:json][timeout:14];(
    nwr["amenity"="marketplace"](around:${radiusMeters},${lat},${lng});
    nwr["shop"="farm"](around:${radiusMeters},${lat},${lng});
    nwr["shop"="greengrocer"](around:${radiusMeters},${lat},${lng});
  );out center 35;`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 16000);
  try {
    const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Overpass HTTP ${res.status}`);
    const data = await res.json();
    const elements = Array.isArray(data?.elements) ? data.elements : [];

    const seen = new Set<string>();
    const results: OsmMarketPlace[] = [];

    for (const el of elements) {
      const pLat = typeof el.lat === 'number' ? el.lat : el.center?.lat;
      const pLng = typeof el.lon === 'number' ? el.lon : el.center?.lon;
      if (typeof pLat !== 'number' || typeof pLng !== 'number') continue;

      const tags = el.tags || {};
      const name = String(tags['name:en'] || tags.name || tags['name:ta'] || '').trim();
      if (!name) continue;

      const key = `${name.toLowerCase()}-${pLat.toFixed(3)}-${pLng.toFixed(3)}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const kind: OsmMarketPlace['kind'] =
        tags.amenity === 'marketplace'
          ? 'marketplace'
          : tags.shop === 'farm'
          ? 'farm_shop'
          : 'greengrocer';

      results.push({
        id: `osm-${el.type}-${el.id}`,
        name,
        kind,
        lat: pLat,
        lng: pLng,
        distanceKm: haversineKm(lat, lng, pLat, pLng),
        address: [tags['addr:street'], tags['addr:suburb'], tags['addr:city']]
          .filter(Boolean)
          .join(', '),
      });
    }

    return results.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 20);
  } finally {
    clearTimeout(timeout);
  }
}
