/**
 * Vercel Serverless Function: /api/mandi-prices
 * Fetches real daily Tamil Nadu mandi prices from official data.gov.in Agmarknet API.
 * Resource ID: 9ef84268-d588-465a-a308-a864a43d0070
 */
const AGMARKNET_RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';

const COMMODITY_MAP = {
  // Fruits (20)
  apple: 'Apple',
  banana: 'Banana',
  mango: 'Mango',
  orange: 'Orange',
  grapes: 'Grapes',
  papaya: 'Papaya',
  guava: 'Guava',
  pomegranate: 'Pomegranate',
  watermelon: 'Water Melon',
  muskmelon: 'Karbuja(Musk Melon)',
  pineapple: 'Pineapple',
  sapota: 'Sapota',
  lemon: 'Lemon',
  sweet_lime: 'Mousambi(Sweet Lime)',
  jackfruit: 'Jack Fruit',
  custard_apple: 'Custard Apple',
  amla: 'Amla(Nelli Kai)',
  dragon_fruit: 'Dragon fruit',
  fig: 'Fig(Anjura/Anjeer)',
  pear: 'Pear(Marasebu)',
  // Vegetables (30)
  tomato: 'Tomato',
  onion: 'Onion',
  small_onion: 'Onion Green',
  potato: 'Potato',
  brinjal: 'Brinjal',
  drumstick: 'Drumstick',
  okra: 'Bhindi(Ladies Finger)',
  chilli: 'Green Chilli',
  carrot: 'Carrot',
  beetroot: 'Beetroot',
  cabbage: 'Cabbage',
  cauliflower: 'Cauliflower',
  beans: 'French Beans (Frasbean)',
  broad_beans: 'Beans',
  cluster_beans: 'Cluster beans',
  bottle_gourd: 'Bottle gourd',
  bitter_gourd: 'Bitter gourd',
  snake_gourd: 'Snakeguard',
  ridge_gourd: 'Ridgeguard(Tori)',
  ash_gourd: 'Ashgourd',
  pumpkin: 'Pumpkin',
  cucumber: 'Cucumbar(Kheera)',
  radish: 'Raddish',
  sweet_potato: 'Sweet Potato',
  tapioca: 'Tapioca',
  raw_banana: 'Banana - Green',
  yam: 'Elephant Yam (Suran)',
  garlic: 'Garlic',
  ginger: 'Ginger(Green)',
  coconut: 'Coconut',
  // Flowers (14)
  jasmine: 'Jasmine',
  rose: 'Rose(Local)',
  marigold: 'Marigold(Calcutta)',
  chrysanthemum: 'Chrysanthemum(Loose)',
  tuberose: 'Tube Rose(Single)',
  crossandra: 'Kanakambaram',
  lotus: 'Lotus',
  hibiscus: 'Hibiscus',
  mullai: 'Jasmine',
  nerium: 'Nerium',
  globe_amaranth: 'Globe Amaranth',
  sunflower: 'Sunflower',
  lily: 'Lily',
  daffodil: 'Daffodil',
};

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.DATA_GOV_API_KEY;
  const district = String(req.query.district || 'Dindigul').trim();
  const cropId = String(req.query.crop || 'tomato').trim().toLowerCase();
  const commodity = COMMODITY_MAP[cropId] || String(req.query.commodity || 'Tomato');

  if (!apiKey) {
    return res.status(200).json({
      source: 'estimated',
      reason: 'DATA_GOV_API_KEY not configured in Vercel Environment Variables.',
      district,
      cropId,
      commodity,
      modalPriceKg: null,
    });
  }

  try {
    const baseUrl = `https://api.data.gov.in/resource/${AGMARKNET_RESOURCE_ID}`;
    const params = new URLSearchParams({
      'api-key': apiKey,
      format: 'json',
      limit: '10',
      'filters[state]': 'Tamil Nadu',
      'filters[commodity]': commodity,
    });
    if (district) {
      params.set('filters[district]', district);
    }

    let response = await fetch(`${baseUrl}?${params.toString()}`);
    let data = response.ok ? await response.json() : null;
    let records = Array.isArray(data?.records) ? data.records : [];
    let scope = 'district';

    // If no district record today, fall back to Tamil Nadu state average for the same commodity
    if (records.length === 0) {
      params.delete('filters[district]');
      response = await fetch(`${baseUrl}?${params.toString()}`);
      data = response.ok ? await response.json() : null;
      records = Array.isArray(data?.records) ? data.records : [];
      scope = 'state';
    }

    if (records.length === 0) {
      return res.status(200).json({
        source: 'estimated',
        reason: `No Agmarknet record published today for ${commodity}.`,
        district,
        cropId,
        commodity,
        modalPriceKg: null,
      });
    }

    const validModal = records
      .map((r) => Number(r.modal_price))
      .filter((n) => Number.isFinite(n) && n > 0);
    const validMin = records
      .map((r) => Number(r.min_price))
      .filter((n) => Number.isFinite(n) && n > 0);
    const validMax = records
      .map((r) => Number(r.max_price))
      .filter((n) => Number.isFinite(n) && n > 0);

    if (validModal.length === 0) {
      return res.status(200).json({
        source: 'estimated',
        district,
        cropId,
        commodity,
        modalPriceKg: null,
      });
    }

    // Agmarknet returns INR per Quintal (100 kg) -> divide by 100 for INR per kg
    const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
    const modalPriceKg = Math.max(1, Math.round(avg(validModal) / 100));
    const minPriceKg = validMin.length ? Math.max(1, Math.round(Math.min(...validMin) / 100)) : modalPriceKg;
    const maxPriceKg = validMax.length ? Math.max(minPriceKg, Math.round(Math.max(...validMax) / 100)) : modalPriceKg;

    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600');
    return res.status(200).json({
      source: 'live_agmarknet',
      scope,
      district,
      cropId,
      commodity,
      marketName: records[0]?.market || district,
      arrivalDate: records[0]?.arrival_date || new Date().toLocaleDateString('en-IN'),
      modalPriceKg,
      minPriceKg,
      maxPriceKg,
      sampleCount: records.length,
    });
  } catch (err) {
    return res.status(200).json({
      source: 'estimated',
      reason: err instanceof Error ? err.message : 'Agmarknet lookup failed',
      district,
      cropId,
      commodity,
      modalPriceKg: null,
    });
  }
}
