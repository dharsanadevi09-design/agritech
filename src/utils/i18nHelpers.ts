import { CropCategory, Language, RiskLevel } from '../types';

export function tSeason(season: string, lang: Language): string {
  if (lang === 'en') return season;
  const map: Record<string, string> = {
    All: 'அனைத்தும்',
    'All Season': 'எல்லா பருவம்',
    Summer: 'கோடை',
    Winter: 'குளிர்காலம்',
    Monsoon: 'மழைக்காலம்',
  };
  return map[season] ?? season;
}

export function tCategory(cat: CropCategory, lang: Language): string {
  if (lang === 'en') {
    return cat === 'fruit' ? 'Fruit' : cat === 'flower' ? 'Flower' : 'Vegetable';
  }
  return cat === 'fruit' ? 'பழம்' : cat === 'flower' ? 'பூ' : 'காய்கறி';
}

export function tRisk(risk: RiskLevel, lang: Language): string {
  if (lang === 'en') return risk.toUpperCase();
  return risk === 'high' ? 'அதிகம்' : risk === 'medium' ? 'நடுத்தரம்' : 'குறைவு';
}

export function tBadge(badge: string, lang: Language): string {
  if (lang === 'en') return badge;
  const map: Record<string, string> = {
    'High Demand': 'அதிக தேவை',
    'Long Life': 'நீண்ட ஆயுள்',
    'Cold Safe': 'குளிருக்கு ஏற்றது',
    Organic: 'இயற்கை',
    'Fresh Pick': 'புதிய அறுவடை',
    'Hill Fresh': 'மலை புதியது',
    'Export Grade': 'ஏற்றுமதி தரம்',
    'Non-GMO': 'இயற்கை விதை',
    'Farm Fresh': 'பண்ணை புதியது',
    Premium: 'உயர் தரம்',
    'Cold Boost': 'குளிர் சிறப்பு',
    'Summer Peak': 'கோடை சிறப்பு',
    'Fast Sale': 'விரைவு விற்பனை',
    'Citrus Fresh': 'புதிய சிட்ரஸ்',
    'Summer Fresh': 'கோடை புதியது',
    'Hardy Transit': 'பயண பாதுகாப்பு',
    'Sweet Grade': 'இனிப்பு தரம்',
    'High Margin': 'அதிக லாபம்',
    'Juice Hub': 'ஜூஸ் தேவை',
    'Panruti Best': 'பண்ருட்டி சிறப்பு',
    Delicate: 'மென்மையானது',
    'Health Crop': 'மருத்துவ பயிர்',
    'Exotic High': 'சிறப்பு உயர் விலை',
    'Ultra Fresh': 'மிகப் புதியது',
    Kodaikanal: 'கொடைக்கானல்',
    'TN Special': 'தமிழக சிறப்பு',
    'Cool Pick': 'குளிர் சிறப்பு',
    'Hill Grade': 'மலைத் தரம்',
    'TN Favorite': 'தமிழக விருப்பம்',
    'Dry Hardy': 'வறட்சி தாங்கும்',
    'Cool Veg': 'குளிர்ச்சியான காய்',
    'High Value': 'அதிக விலை',
    'Fresh Cut': 'புதிய அறுவடை',
    'Daily Demand': 'தினசரி தேவை',
    'Ultra Hardy': 'நீண்ட நாள் தாங்கும்',
    'Long Storage': 'நீண்ட சேமிப்பு',
    'Fresh Bundle': 'புதிய கட்டு',
    'Factory Hub': 'ஆலை தேவை',
    'Bulk Staple': 'மொத்த தேவை',
    'Very Hardy': 'உறுதியானது',
    'Spice Gold': 'நறுமணப் பயிர்',
    'Pollachi Best': 'பொள்ளாச்சி சிறப்பு',
    'Hosur Export': 'ஓசூர் ஏற்றுமதி',
    'Festival Pick': 'பண்டிகை சிறப்பு',
    Fragrant: 'நறுமணம்',
    'Long Bloom': 'நீண்ட மலர்',
    'Top Value': 'உயர் விலை',
    'Temple Peak': 'கோவில் தேவை',
    'Herbal + Pooja': 'மூலிகை / பூஜை',
    'Fragrant Peak': 'மணக்கும் பூ',
    'Temple Daily': 'தினசரி பூஜை',
    'Long Lasting': 'வாடாத மலர்',
    'Decor Boom': 'அலங்கார தேவை',
    'Premium Stem': 'உயர் தண்டு பூ',
    'Exotic Bloom': 'சிறப்பு மலர்',
  };
  return map[badge] ?? badge;
}
