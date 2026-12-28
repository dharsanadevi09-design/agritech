import { CropId, CropInfo, DistrictInfo, MarketNode, RiskLevel } from '../types';
import { getPrimaryRealMandiForDistrict, haversineKm } from './realMandis';

type CropSeed = [
  CropId, 'fruit' | 'vegetable' | 'flower', string, string, string[], string,
  number, string, string, number, number, number, number, number, number, number,
  string, 'All Season' | 'Summer' | 'Winter' | 'Monsoon', number, number, string, string, string
];

// Compact, accurate catalog tuple -> builds all 64 TN Fruits, Vegetables & Flowers cleanly
const SEEDS: CropSeed[] = [
  // ==================== FRUITS (20) ====================
  ['apple', 'fruit', 'Apple', 'ஆப்பிள்', ['apple', 'aappil', 'ஆப்பிள்'], '🍎', 18, 'boxes', 'பெட்டி', 170, 2, 18, 90, 0.85, 0.17, 0.25, '#DC2626', 'Winter', 4.8, 230, 'Cold Safe', 'High value crate — steady urban retail margin.', 'அதிக விலை பழம் — நகர சந்தையில் நிலையான லாபம்.'],
  ['banana', 'fruit', 'Banana', 'வாழைப்பழம்', ['banana', 'vazhai', 'valai', 'vazhaipazham', 'வாழை', 'வாழைப்பழம்'], '🍌', 20, 'bunches', 'தார்', 32, 13, 6, 21, 1.75, 0.20, 0.14, '#D97706', 'All Season', 4.9, 410, 'Farm Fresh', 'Festival-sensitive fruit — strong auspicious demand.', 'திருவிழா நாட்களில் விலை வேகமாக உயரும்.'],
  ['mango', 'fruit', 'Mango', 'மாம்பழம்', ['mango', 'mambazham', 'maambazham', 'mangai', 'மாம்பழம்', 'மாங்காய்'], '🥭', 20, 'crates', 'கிரேட்', 78, 12, 6, 22, 1.80, 0.29, 0.22, '#F59E0B', 'Summer', 5.0, 512, 'Premium', 'Krishnagiri/Salem king crop — high profit & bruising risk.', 'கிருஷ்ணகிரி/சேலம் சிறப்பு — அடிபடாமல் அனுப்பினால் அதிக லாபம்.'],
  ['orange', 'fruit', 'Orange', 'ஆரஞ்சு', ['orange', 'oranju', 'ஆரஞ்சு'], '🍊', 20, 'crates', 'கிரேட்', 65, 6, 12, 45, 1.05, 0.20, 0.18, '#EA580C', 'Winter', 4.8, 244, 'Citrus Fresh', 'Good transit durability with steady juice demand.', 'பயணத்தில் நன்றாக தாங்கும் — ஜூஸ் தேவை அதிகம்.'],
  ['grapes', 'fruit', 'Grapes', 'திராட்சை', ['grape', 'grapes', 'thiratchai', 'drakshai', 'திராட்சை'], '🍇', 10, 'boxes', 'பெட்டி', 68, 1, 4, 30, 2.10, 0.28, 0.24, '#6D28D9', 'Summer', 4.9, 274, 'Cold Boost', 'Theni/Cumbum variety — cold chain multiplies shelf life.', 'தேனி/கம்பம் திராட்சை — குளிர் சேமிப்பு 6x ஆயுள்.'],
  ['papaya', 'fruit', 'Papaya', 'பப்பாளி', ['papaya', 'pappali', 'பப்பாளி'], '🍈', 25, 'crates', 'கிரேட்', 34, 10, 5, 16, 1.90, 0.22, 0.15, '#EA580C', 'All Season', 4.7, 168, 'Fast Sale', 'Ripens fast above 30°C — match nearby buyers quickly.', 'வெப்பத்தில் வேகமாக பழுக்கும் — அருகில் உடனே விற்கவும்.'],
  ['guava', 'fruit', 'Guava', 'கொய்யா', ['guava', 'koyya', 'koyyapazham', 'கொய்யா'], '🍐', 20, 'crates', 'கிரேட்', 48, 9, 5, 18, 1.78, 0.23, 0.16, '#65A30D', 'All Season', 4.8, 184, 'Organic', 'Crisp pink/white guava — strong retail demand.', 'புதிய கொய்யா — சில்லறை & ஜூஸ் தேவை அதிகம்.'],
  ['pomegranate', 'fruit', 'Pomegranate', 'மாதுளை', ['pomegranate', 'mathulai', 'madhulai', 'மாதுளை'], '🫐', 15, 'boxes', 'பெட்டி', 120, 6, 14, 60, 0.90, 0.21, 0.22, '#BE123C', 'Winter', 4.9, 196, 'Export Grade', 'Thick rind protects transit — strong city buyer payout.', 'உறுதியான தோல் — தூர பயணத்திற்கு ஏற்றது.'],
  ['watermelon', 'fruit', 'Watermelon', 'தர்பூசணி', ['watermelon', 'tharpoosani', 'tharbuz', 'melon', 'தர்பூசணி'], '🍉', 40, 'lots', 'கூடை', 16, 12, 11, 21, 1.12, 0.28, 0.08, '#E11D48', 'Summer', 4.7, 222, 'Summer Peak', 'Bulk summer volume — optimize truckload cost.', 'கோடை கால அதிக விற்பனை — போக்குவரத்து செலவு முக்கியம்.'],
  ['muskmelon', 'fruit', 'Muskmelon', 'கிர்ணிப்பழம்', ['muskmelon', 'kirni', 'kirnipazham', 'mulam', 'கிர்ணி', 'கிர்ணிப்பழம்'], '🍈', 30, 'crates', 'கிரேட்', 26, 8, 6, 16, 1.55, 0.26, 0.12, '#F59E0B', 'Summer', 4.7, 142, 'Summer Fresh', 'Sweet summer favorite — quick chill preserves aroma.', 'கோடை சிறப்பு — குளிரில் வைத்தால் சுவை மாறாது.'],
  ['pineapple', 'fruit', 'Pineapple', 'அன்னாசி', ['pineapple', 'annasi', 'அன்னாசி'], '🍍', 25, 'crates', 'கிரேட்', 44, 9, 9, 28, 1.20, 0.21, 0.14, '#EAB308', 'All Season', 4.8, 176, 'Hardy Transit', 'Tough skin supports longer city transport safely.', 'உறுதியான பழம் — நீண்ட பயணத்திற்கு பாதுகாப்பானது.'],
  ['sapota', 'fruit', 'Sapota', 'சப்போட்டா', ['sapota', 'chikoo', 'sappota', 'சப்போட்டா'], '🥔', 20, 'crates', 'கிரேட்', 52, 12, 4, 15, 1.95, 0.23, 0.16, '#92400E', 'Summer', 4.8, 158, 'Sweet Grade', 'Ripens quickly — dispatch firm fruits to city buyers.', 'வேகமாக பழுக்கும் — காயாகவே நகர சந்தைக்கு அனுப்பவும்.'],
  ['lemon', 'fruit', 'Lemon', 'எலுமிச்சை', ['lemon', 'elumichai', 'lime', 'எலுமிச்சை'], '🍋', 20, 'bags', 'மூட்டை', 85, 10, 14, 60, 0.88, 0.30, 0.16, '#FACC15', 'All Season', 4.8, 265, 'High Margin', 'Price spikes strongly during peak summer months.', 'கோடையில் விலை பல மடங்கு உயரும்.'],
  ['sweet_lime', 'fruit', 'Sweet Lime', 'சாத்துக்குடி', ['sweet lime', 'mosambi', 'sathukudi', 'saathukudi', 'சாத்துக்குடி'], '🍊', 25, 'bags', 'மூட்டை', 56, 8, 12, 48, 0.98, 0.22, 0.15, '#84CC16', 'Summer', 4.7, 172, 'Juice Hub', 'Strong hospital & juice-bar demand year-round.', 'ஜூஸ் கடை தேவை எப்போதும் அதிகம்.'],
  ['jackfruit', 'fruit', 'Jackfruit', 'பலாப்பழம்', ['jackfruit', 'palapazham', 'pala', 'பலா', 'பலாப்பழம்'], '🍈', 35, 'lots', 'கூடை', 38, 12, 6, 18, 1.48, 0.24, 0.12, '#A16207', 'Summer', 4.9, 214, 'Panruti Best', 'High seasonal value — match wholesale buyers early.', 'பண்ருட்டி சிறப்பு — மொத்த வியாபாரிகளுக்கு உடனே அனுப்பவும்.'],
  ['custard_apple', 'fruit', 'Custard Apple', 'சீத்தாப்பழம்', ['custard apple', 'sitaphal', 'seethapazham', 'சீத்தாப்பழம்'], '🍏', 15, 'boxes', 'பெட்டி', 95, 13, 3, 10, 2.25, 0.28, 0.24, '#65A30D', 'Winter', 4.8, 146, 'Delicate', 'Soft fruit bruises easily — cushion crate packing.', 'மென்மையான பழம் — பாதுகாப்பான பெட்டி பேக்கிங் அவசியம்.'],
  ['amla', 'fruit', 'Amla', 'நெல்லிக்காய்', ['amla', 'nellikkai', 'nelli', 'நெல்லிக்காய்'], '🟢', 25, 'bags', 'மூட்டை', 48, 5, 10, 42, 1.02, 0.19, 0.13, '#65A30D', 'Winter', 4.8, 160, 'Health Crop', 'Long cold life — strong pickle & ayurveda demand.', 'நீண்ட நாள் தாங்கும் — ஊறுகாய் & மருந்து தேவை அதிகம்.'],
  ['dragon_fruit', 'fruit', 'Dragon Fruit', 'டிராகன் பழம்', ['dragon fruit', 'dragon', 'டிராகன்', 'டிராகன் பழம்'], '🌺', 10, 'boxes', 'பெட்டி', 190, 8, 8, 28, 1.32, 0.25, 0.30, '#DB2777', 'Monsoon', 4.9, 138, 'Exotic High', 'Top urban retail payout per kg with cold chain.', 'நகர சூப்பர் மார்க்கெட்டில் மிக அதிக விலை.'],
  ['fig', 'fruit', 'Fig', 'அத்திப்பழம்', ['fig', 'aththipazham', 'athi', 'அத்தி', 'அத்திப்பழம்'], '🫐', 8, 'boxes', 'பெட்டி', 165, 2, 2.5, 9, 2.45, 0.27, 0.42, '#7E22CE', 'Summer', 4.8, 121, 'Ultra Fresh', 'Very perishable — fast morning pickup is critical.', 'மிக விரைவில் கெடும் — அதிகாலை பிக்கப் முக்கியம்.'],
  ['pear', 'fruit', 'Pear', 'பேரிக்காய்', ['pear', 'perikkai', 'பேரிக்காய்'], '🍐', 18, 'boxes', 'பெட்டி', 115, 2, 12, 65, 0.92, 0.19, 0.20, '#84CC16', 'Winter', 4.7, 132, 'Kodaikanal', 'Hill-grown favorite — stores cleanly in cold room.', 'மலைப்பழம் — குளிர் சேமிப்பில் நீண்ட நாள் தாங்கும்.'],

  // ==================== VEGETABLES (30) ====================
  ['tomato', 'vegetable', 'Tomato', 'தக்காளி', ['tomato', 'thakkali', 'thakali', 'தக்காளி'], '🍅', 25, 'crates', 'கிரேட்', 18, 10, 5, 18, 1.95, 0.30, 0.16, '#DC2626', 'All Season', 4.9, 342, 'High Demand', 'Ripe farm tomatoes — sensitive to heat & transit delays.', 'புதிய பண்ணை தக்காளி — வெப்பம் & தாமதத்தால் விரைவில் அழுகும்.'],
  ['onion', 'vegetable', 'Onion', 'வெங்காயம்', ['onion', 'vengayam', 'vengaiyam', 'வெங்காயம்'], '🧅', 50, 'bags', 'மூட்டை', 28, 4, 28, 90, 0.65, 0.24, 0.09, '#9333EA', 'All Season', 4.8, 280, 'Long Life', 'Low spoilage risk — ideal for smart price-timing hold.', 'நீண்ட நாள் தாங்கும் — நல்ல விலைக்கு காத்திருக்க ஏற்றது.'],
  ['small_onion', 'vegetable', 'Small Onion', 'சின்ன வெங்காயம்', ['small onion', 'chinna vengayam', 'shallot', 'சின்ன வெங்காயம்'], '🧅', 40, 'bags', 'மூட்டை', 68, 4, 25, 85, 0.72, 0.29, 0.14, '#A855F7', 'All Season', 4.9, 265, 'TN Special', 'Strong kitchen demand — big seasonal price swings.', 'தமிழக சமையல் சிறப்பு — சீசனில் விலை வேகமாக உயரும்.'],
  ['potato', 'vegetable', 'Potato', 'உருளைக்கிழங்கு', ['potato', 'urulai', 'urulaikizhangu', 'உருளை', 'உருளைக்கிழங்கு'], '🥔', 50, 'bags', 'மூட்டை', 24, 7, 22, 80, 0.72, 0.18, 0.08, '#B45309', 'Winter', 4.7, 198, 'Cold Safe', 'Steady demand crop — great cold-storage margin.', 'நிலையான தேவை — குளிர் சேமிப்பில் நல்ல லாபம்.'],
  ['brinjal', 'vegetable', 'Brinjal', 'கத்தரிக்காய்', ['brinjal', 'eggplant', 'kathirikkai', 'kathirikai', 'கத்தரிக்காய்', 'கத்திரிக்காய்'], '🍆', 25, 'crates', 'கிரேட்', 26, 10, 6, 18, 1.55, 0.23, 0.14, '#7E22CE', 'All Season', 4.7, 164, 'Fresh Pick', 'Strong daily morning mandi demand.', 'தினசரி மண்டியில் எப்போதும் நல்ல தேவை.'],
  ['drumstick', 'vegetable', 'Drumstick', 'முருங்கைக்காய்', ['drumstick', 'murungai', 'murungaikkai', 'முருங்கை', 'முருங்கைக்காய்'], '🥒', 20, 'bundles', 'கட்டு', 54, 12, 5, 16, 1.68, 0.31, 0.19, '#15803D', 'Summer', 4.9, 210, 'Export Grade', 'High export margin — volatile pricing across seasons.', 'ஏற்றுமதி தரம் — சீசனில் மிக அதிக விலை கிடைக்கும்.'],
  ['okra', 'vegetable', "Lady's Finger", 'வெண்டைக்காய்', ['okra', 'bhindi', 'vendakkai', 'vendaikkai', 'ladies finger', "lady's finger", 'வெண்டை', 'வெண்டைக்காய்'], '🫛', 18, 'crates', 'கிரேட்', 32, 8, 4, 12, 2.05, 0.25, 0.18, '#16A34A', 'Summer', 4.8, 178, 'Organic', 'Tender pods — early 6 AM dispatch prevents darkening.', 'மென்மையான காய் — அதிகாலை அனுப்பினால் நிறம் மாறாது.'],
  ['chilli', 'vegetable', 'Green Chilli', 'பச்சை மிளகாய்', ['chilli', 'chili', 'milagai', 'milaga', 'மிளகாய்', 'பச்சை மிளகாய்'], '🌶️', 15, 'crates', 'கிரேட்', 42, 9, 7, 24, 1.45, 0.27, 0.18, '#16A34A', 'All Season', 4.8, 215, 'Organic', 'High value per kg — keep cool to retain crispness.', 'கிலோவுக்கு அதிக விலை — குளிரில் பசுமை நிற்கும்.'],
  ['carrot', 'vegetable', 'Carrot', 'கேரட்', ['carrot', 'kerat', 'கேரட்'], '🥕', 40, 'bags', 'மூட்டை', 36, 2, 9, 45, 1.15, 0.22, 0.12, '#EA580C', 'Winter', 4.9, 245, 'Hill Fresh', 'Ooty/Kodaikanal grade — thrives with chilled transport.', 'மலைப் பயிர் — குளிரூட்டப்பட்ட போக்குவரத்தில் அதிக லாபம்.'],
  ['beetroot', 'vegetable', 'Beetroot', 'பீட்ரூட்', ['beetroot', 'beet', 'பீட்ரூட்'], '🫐', 40, 'bags', 'மூட்டை', 32, 2, 12, 50, 1.05, 0.21, 0.11, '#9F1239', 'Winter', 4.8, 166, 'Cold Boost', 'Hardy root crop — good urban supermarket demand.', 'உறுதியான வேர் காய் — சூப்பர் மார்க்கெட் தேவை அதிகம்.'],
  ['cabbage', 'vegetable', 'Cabbage', 'முட்டைக்கோஸ்', ['cabbage', 'muttaikose', 'kose', 'முட்டைக்கோஸ்', 'கோஸ்'], '🥬', 40, 'bags', 'மூட்டை', 20, 1, 12, 48, 1.05, 0.20, 0.10, '#22C55E', 'Winter', 4.6, 152, 'Non-GMO', 'Hardy leafy brassica — great for longer city routes.', 'தூர நகர மண்டிகளுக்கு அனுப்ப பாதுகாப்பானது.'],
  ['cauliflower', 'vegetable', 'Cauliflower', 'காலிஃபிளவர்', ['cauliflower', 'cauli', 'காலிஃபிளவர்'], '🥦', 25, 'crates', 'கிரேட்', 34, 2, 6, 24, 1.60, 0.26, 0.16, '#84CC16', 'Winter', 4.8, 174, 'Cool Pick', 'Keep shaded from direct sun to keep florets white.', 'வெயில் படாமல் வைத்தால் வெள்ளை நிறம் மாறாது.'],
  ['beans', 'vegetable', 'Beans', 'பீன்ஸ்', ['beans', 'french beans', 'பீன்ஸ்'], '🫛', 20, 'bags', 'மூட்டை', 58, 5, 5, 16, 1.72, 0.28, 0.19, '#15803D', 'Winter', 4.9, 198, 'Hill Grade', 'High value per kg — strong hotel & retail demand.', 'ஓட்டல் & சில்லறை தேவை மிக அதிகம்.'],
  ['broad_beans', 'vegetable', 'Broad Beans', 'அவரைக்காய்', ['broad beans', 'avaraikkai', 'avarai', 'அவரை', 'அவரைக்காய்'], '🫛', 20, 'bags', 'மூட்டை', 48, 6, 5, 15, 1.68, 0.25, 0.17, '#16A34A', 'Winter', 4.8, 149, 'TN Favorite', 'Cool-season staple with reliable morning sales.', 'குளிர்கால சிறப்பு — காலை விற்பனை நன்றாக இருக்கும்.'],
  ['cluster_beans', 'vegetable', 'Cluster Beans', 'கொத்தவரங்காய்', ['cluster beans', 'kothavarangai', 'கொத்தவரங்காய்'], '🫛', 20, 'bags', 'மூட்டை', 38, 8, 5, 14, 1.65, 0.24, 0.16, '#15803D', 'Summer', 4.7, 134, 'Dry Hardy', 'Heat-tolerant crop with steady local mandi buyers.', 'வெயிலை தாங்கும் பயிர் — நிலையான மண்டி தேவை.'],
  ['bottle_gourd', 'vegetable', 'Bottle Gourd', 'சுரைக்காய்', ['bottle gourd', 'suraikkai', 'surai', 'சுரைக்காய்'], '🥒', 35, 'lots', 'கூடை', 18, 10, 8, 22, 1.25, 0.20, 0.09, '#65A30D', 'Summer', 4.6, 128, 'Cool Veg', 'Low risk crop — easy local bulk dispatch.', 'குறைந்த அழுகல் அபாயம் — உள்ளூர் விற்பனைக்கு எளிது.'],
  ['bitter_gourd', 'vegetable', 'Bitter Gourd', 'பாகற்காய்', ['bitter gourd', 'pagarkai', 'pavakkai', 'பாகற்காய்'], '🥒', 20, 'crates', 'கிரேட்', 44, 10, 6, 18, 1.52, 0.24, 0.16, '#15803D', 'All Season', 4.8, 156, 'High Value', 'Good wholesale rate across urban health markets.', 'சந்தையில் நல்ல மொத்த விலை கிடைக்கும்.'],
  ['snake_gourd', 'vegetable', 'Snake Gourd', 'புடலங்காய்', ['snake gourd', 'pudalangai', 'புடலங்காய்'], '🥒', 25, 'bundles', 'கட்டு', 28, 10, 6, 16, 1.48, 0.22, 0.12, '#4D7C0F', 'Monsoon', 4.7, 124, 'Fresh Cut', 'Harvest tender for higher grade mandi pricing.', 'இளம்பருவத்தில் அறுவடை செய்தால் அதிக விலை.'],
  ['ridge_gourd', 'vegetable', 'Ridge Gourd', 'பீர்க்கங்காய்', ['ridge gourd', 'peerkangai', 'பீர்க்கங்காய்'], '🥒', 20, 'crates', 'கிரேட்', 36, 9, 5, 14, 1.70, 0.25, 0.15, '#15803D', 'Monsoon', 4.7, 138, 'Daily Demand', 'Avoid bruising ridges during crate stacking.', 'கிரேட்டில் அடிபடாமல் அடுக்கினால் நல்ல தரம்.'],
  ['ash_gourd', 'vegetable', 'Ash Gourd', 'பூசணிக்காய்', ['ash gourd', 'poosanikkai', 'white pumpkin', 'பூசணிக்காய்'], '🍈', 50, 'lots', 'கூடை', 18, 13, 35, 90, 0.55, 0.19, 0.06, '#84CC16', 'All Season', 4.7, 130, 'Ultra Hardy', 'Stores naturally for weeks with minimal rot.', 'இயற்கையாகவே பல வாரம் கெடாமல் இருக்கும்.'],
  ['pumpkin', 'vegetable', 'Pumpkin', 'பரங்கிக்காய்', ['pumpkin', 'parangikkai', 'yellow pumpkin', 'பரங்கிக்காய்'], '🎃', 50, 'lots', 'கூடை', 20, 12, 30, 80, 0.62, 0.20, 0.07, '#EA580C', 'All Season', 4.8, 148, 'Long Storage', 'Easy storage wait for better festival market rates.', 'திருவிழா விலை வரும் வரை பாதுகாப்பாக வைக்கலாம்.'],
  ['cucumber', 'vegetable', 'Cucumber', 'வெள்ளரிக்காய்', ['cucumber', 'vellarikkai', 'vellari', 'வெள்ளரிக்காய்'], '🥒', 30, 'bags', 'மூட்டை', 22, 10, 6, 16, 1.62, 0.24, 0.11, '#22C55E', 'Summer', 4.7, 162, 'Summer Peak', 'Peak summer demand — sell crisp early morning.', 'கோடையில் அதிக விற்பனை — காலையில் விற்பது சிறப்பு.'],
  ['radish', 'vegetable', 'Radish', 'முள்ளங்கி', ['radish', 'mullangi', 'முள்ளங்கி'], '🥕', 30, 'bundles', 'கட்டு', 24, 1, 7, 25, 1.38, 0.21, 0.10, '#E2E8F0', 'Winter', 4.6, 126, 'Fresh Bundle', 'Keep moist & cool to avoid spongy texture.', 'ஈரப்பதம் காத்தால் காய் புதியதாக இருக்கும்.'],
  ['sweet_potato', 'vegetable', 'Sweet Potato', 'சர்க்கரைவள்ளிக்கிழங்கு', ['sweet potato', 'sarkarai valli', 'சர்க்கரைவள்ளிக்கிழங்கு'], '🍠', 40, 'bags', 'மூட்டை', 34, 13, 20, 60, 0.78, 0.20, 0.09, '#C2410C', 'Winter', 4.8, 140, 'Long Life', 'Strong Pongal & winter seasonal spike.', 'பொங்கல் & குளிர்காலத்தில் அதிக தேவை.'],
  ['tapioca', 'vegetable', 'Tapioca', 'மரவள்ளிக்கிழங்கு', ['tapioca', 'maravalli', 'cassava', 'மரவள்ளிக்கிழங்கு'], '🥔', 50, 'bags', 'மூட்டை', 18, 12, 4, 14, 1.85, 0.18, 0.07, '#A16207', 'All Season', 4.7, 154, 'Factory Hub', 'Match sago mills early — degrades fast after harvest.', 'ஜவ்வரிசி ஆலைகளுக்கு உடனே அனுப்புவது நல்லது.'],
  ['raw_banana', 'vegetable', 'Raw Banana', 'வாழைக்காய்', ['raw banana', 'vazhaikkai', 'வாழைக்காய்'], '🍌', 25, 'bunches', 'தார்', 26, 13, 8, 22, 1.42, 0.21, 0.11, '#65A30D', 'All Season', 4.8, 170, 'Bulk Staple', 'Steady catering & wedding demand year-round.', 'விழா மற்றும் கேட்டரிங் தேவை எப்போதும் அதிகம்.'],
  ['yam', 'vegetable', 'Yam', 'சேனைக்கிழங்கு', ['yam', 'senaikizhangu', 'elephant yam', 'சேனைக்கிழங்கு'], '🥔', 40, 'bags', 'மூட்டை', 38, 13, 30, 75, 0.60, 0.19, 0.08, '#78350F', 'All Season', 4.8, 136, 'Very Hardy', 'Cured yams last weeks — ideal timing crop.', 'பல வாரம் கெடாமல் பாதுகாப்பாக வைக்கலாம்.'],
  ['garlic', 'vegetable', 'Garlic', 'பூண்டு', ['garlic', 'poondu', 'பூண்டு'], '🧄', 30, 'bags', 'மூட்டை', 165, 2, 45, 150, 0.48, 0.28, 0.18, '#E7E5E4', 'Winter', 4.9, 286, 'High Value', 'Kodaikanal GI famous — top storage investment.', 'கொடைக்கானல் பூண்டு — அதிக நாள் சேமித்து நல்ல லாபம்.'],
  ['ginger', 'vegetable', 'Ginger', 'இஞ்சி', ['ginger', 'inji', 'இஞ்சி'], '🫚', 30, 'bags', 'மூட்டை', 110, 13, 35, 120, 0.56, 0.27, 0.16, '#B45309', 'Monsoon', 4.9, 240, 'Spice Gold', 'Very hardy spice root — strong wholesale margin.', 'நீண்ட நாள் தாங்கும் — சிறந்த மொத்த விலை.'],
  ['coconut', 'vegetable', 'Coconut', 'தேங்காய்', ['coconut', 'thengai', 'தேங்காய்'], '🥥', 50, 'bags', 'மூட்டை', 42, 12, 45, 120, 0.45, 0.18, 0.06, '#78350F', 'All Season', 4.9, 320, 'Pollachi Best', 'Minimal spoilage — time sales for festival peaks.', 'அழுகல் மிகக் குறைவு — பண்டிகை விலைக்கு விற்கலாம்.'],

  // ==================== FLOWERS (14 UNIQUE) ====================
  ['jasmine', 'flower', 'Jasmine', 'மல்லிகை', ['jasmine', 'malli', 'malligai', 'mallipoo', 'மல்லி', 'மல்லிகை'], '🤍', 5, 'baskets', 'கூடை', 480, 5, 1.5, 5, 2.85, 0.35, 1.20, '#0D9488', 'Summer', 5.0, 495, 'Ultra Fresh', 'Madurai pride — hourly freshness & festival +60% surges!', 'மதுரை மல்லிகை — மணிநேரத்தில் விலை மாறும், திருவிழாவில் +60%!'],
  ['rose', 'flower', 'Rose', 'ரோஜா', ['rose', 'roja', 'roja poo', 'ரோஜா'], '🌹', 8, 'bundles', 'கட்டு', 210, 4, 2.5, 10, 2.45, 0.32, 0.85, '#E11D48', 'Winter', 4.9, 318, 'Hosur Export', 'Cold room extends bloom 4x — wedding peak favorite.', 'குளிர் அறை 4 மடங்கு ஆயுள் — முகூர்த்த நாட்களில் அதிக விலை.'],
  ['marigold', 'flower', 'Marigold', 'சாமந்தி', ['marigold', 'samanthi', 'chendu malli', 'சாமந்தி', 'செண்டு மல்லி'], '🌼', 10, 'bags', 'மூட்டை', 95, 6, 3, 9, 2.20, 0.34, 0.45, '#F59E0B', 'Monsoon', 4.8, 229, 'Festival Pick', 'Huge Pongal, Diwali & Ayudha Pooja surges.', 'பண்டிகை நாட்களில் மிக அதிக தேவை & விலை உயர்வு.'],
  ['chrysanthemum', 'flower', 'Chrysanthemum', 'செவ்வந்தி', ['chrysanthemum', 'sevvanthi', 'sevanthi', 'செவ்வந்தி'], '🌻', 8, 'bags', 'மூட்டை', 140, 4, 3.5, 12, 2.00, 0.30, 0.55, '#D97706', 'Winter', 4.7, 148, 'Long Bloom', 'Sturdy petals handle temple & city routes well.', 'உறுதியான இதழ்கள் — கோவில் & நகர சந்தைக்கு ஏற்றது.'],
  ['tuberose', 'flower', 'Tuberose', 'சம்பங்கி', ['tuberose', 'sampangi', 'sambangi', 'சம்பங்கி'], '💐', 6, 'baskets', 'கூடை', 240, 5, 2, 8, 2.55, 0.33, 0.90, '#059669', 'Monsoon', 4.8, 162, 'Fragrant', 'Garland favorite — dispatch chilled before noon heat.', 'மாலை கட்ட பிரபலம் — வெயில் ஏறும் முன் அனுப்பவும்.'],
  ['crossandra', 'flower', 'Kanakambaram', 'கனகாம்பரம்', ['crossandra', 'kanakambaram', 'kanagambaram', 'கனகாம்பரம்'], '🌺', 4, 'baskets', 'கூடை', 560, 6, 2, 6, 2.65, 0.35, 1.10, '#EA580C', 'Summer', 4.9, 204, 'Top Value', 'Crossandra — highest ₹/kg flower, zero-delay priority!', 'அதிகபட்ச ₹/கிலோ பூ — தாமதமின்றி உடனே அனுப்பவும்!'],
  ['lotus', 'flower', 'Lotus', 'தாமரை', ['lotus', 'thamarai', 'thaamarai', 'தாமரை'], '🪷', 5, 'bundles', 'கட்டு', 320, 8, 2, 7, 2.40, 0.29, 0.80, '#EC4899', 'Monsoon', 4.9, 189, 'Temple Peak', 'High temple demand — cool damp packing retains freshness.', 'கோவில் தேவை அதிகம் — குளிர்ந்த ஈர பேக்கிங் நல்லது.'],
  ['hibiscus', 'flower', 'Hibiscus', 'செம்பருத்தி', ['hibiscus', 'sembaruthi', 'chembaruthi', 'செம்பருத்தி'], '🌺', 5, 'baskets', 'கூடை', 180, 6, 1.5, 5, 2.75, 0.30, 0.70, '#DC2626', 'All Season', 4.8, 144, 'Herbal + Pooja', 'Temple & herbal drying demand — fast morning sale.', 'கோவில் & மூலிகை தேவை அதிகம் — காலை விற்பனை சிறந்தது.'],
  ['mullai', 'flower', 'Mullai', 'முல்லை', ['mullai', 'mullaipoo', 'முல்லை'], '🤍', 5, 'baskets', 'கூடை', 420, 5, 1.5, 5, 2.80, 0.34, 1.10, '#14B8A6', 'Monsoon', 4.9, 212, 'Fragrant Peak', 'Traditional garland bloom — strong evening market.', 'பாரம்பரிய மாலை பூ — மாலை சந்தையில் அதிக விலை.'],
  ['nerium', 'flower', 'Nerium', 'அரளி', ['nerium', 'arali', 'oleander', 'அரளி'], '🌸', 8, 'bags', 'மூட்டை', 160, 7, 2.5, 8, 2.25, 0.29, 0.55, '#EC4899', 'All Season', 4.7, 136, 'Temple Daily', 'Consistent temple demand with sturdy petals.', 'தினசரி கோவில் தேவை — இதழ்கள் நன்றாக தாங்கும்.'],
  ['globe_amaranth', 'flower', 'Globe Amaranth', 'வாடாமல்லி', ['globe amaranth', 'vadamalli', 'vaadamalli', 'வாடாமல்லி'], '🟣', 8, 'bags', 'மூட்டை', 130, 8, 5, 16, 1.55, 0.26, 0.45, '#9333EA', 'All Season', 4.8, 142, 'Long Lasting', 'Non-wilting bloom — lowest spoilage among flowers!', 'வாடாத மலர் — பூக்களில் அழுகல் மிகக் குறைவு!'],
  ['sunflower', 'flower', 'Sunflower', 'சூரியகாந்தி', ['sunflower', 'suriyakandhi', 'sooriyagandhi', 'சூரியகாந்தி'], '🌻', 12, 'bundles', 'கட்டு', 120, 4, 4, 12, 1.95, 0.25, 0.50, '#EAB308', 'Summer', 4.8, 158, 'Decor Boom', 'Event decor favorite — keep stems cool in transit.', 'விழா அலங்காரத்திற்கு பிரபலம் — தண்டுகளை குளிரில் வைக்கவும்.'],
  ['lily', 'flower', 'Lily', 'லில்லி', ['lily', 'lilli', 'லில்லி'], '🤍', 6, 'bundles', 'கட்டு', 290, 3, 3, 12, 2.15, 0.30, 0.90, '#0284C7', 'Winter', 4.9, 174, 'Premium Stem', 'High bouquet price — cold chain preserves petals.', 'பூங்கொத்து விலை அதிகம் — குளிர் சேமிப்பு மிகவும் நல்லது.'],
  ['daffodil', 'flower', 'Daffodil', 'டாஃபோடில்', ['daffodil', 'daffodils', 'டாஃபோடில்'], '🌼', 6, 'bundles', 'கட்டு', 260, 2, 3, 11, 2.20, 0.28, 0.85, '#FACC15', 'Winter', 4.7, 118, 'Exotic Bloom', 'Seasonal cool-climate flower for urban florists.', 'குளிர்கால சிறப்பு பூ — நகர மலர் சந்தைக்கு ஏற்றது.'],
];

export const CROPS: Record<CropId, CropInfo> = Object.fromEntries(
  SEEDS.map((s) => [
    s[0],
    {
      id: s[0],
      category: s[1],
      name: { en: s[2], ta: s[3] },
      tanglish: s[4],
      emoji: s[5],
      crateKg: s[6],
      unitLabel: { en: s[7], ta: s[8] },
      basePriceKg: s[9],
      idealTempC: s[10],
      shelfLifeAmbientDays: s[11],
      shelfLifeColdDays: s[12],
      q10Perishability: s[13],
      priceVolatility: s[14],
      coldStoreCostPerKgPerDay: s[15],
      color: s[16],
      season: s[17],
      rating: s[18],
      ratedCount: s[19],
      badge: s[20],
      description: { en: s[21], ta: s[22] },
    } satisfies CropInfo,
  ])
) as Record<CropId, CropInfo>;

export const CROP_LIST: CropInfo[] = Object.values(CROPS);

// ==================== ALL 38 TAMIL NADU DISTRICTS ====================
export const DISTRICTS: DistrictInfo[] = [
  { id: 'ariyalur', name: 'Ariyalur', nameTa: 'அரியலூர்', lat: 11.1401, lng: 79.0786, defaultTempC: 34, defaultHumidity: 62, localMandiName: 'Ariyalur Daily Market', cityMandiName: 'Trichy Gandhi Market', cityMandiDistanceKm: 72, priceMultiplier: 0.96, arrivalPressure: 0.12 },
  { id: 'chengalpattu', name: 'Chengalpattu', nameTa: 'செங்கல்பட்டு', lat: 12.6919, lng: 79.9760, defaultTempC: 33, defaultHumidity: 72, localMandiName: 'Chengalpattu Agri Market', cityMandiName: 'Chennai Koyambedu Market', cityMandiDistanceKm: 56, priceMultiplier: 1.12, arrivalPressure: -0.02 },
  { id: 'chennai', name: 'Chennai', nameTa: 'சென்னை', lat: 13.0694, lng: 80.1948, defaultTempC: 34, defaultHumidity: 76, localMandiName: 'Koyambedu Wholesale Market', cityMandiName: 'Hosur Agri Trade Hub', cityMandiDistanceKm: 305, priceMultiplier: 1.24, arrivalPressure: -0.10 },
  { id: 'coimbatore', name: 'Coimbatore', nameTa: 'கோயம்புத்தூர்', lat: 11.0168, lng: 76.9558, defaultTempC: 30, defaultHumidity: 66, localMandiName: 'Mettupalayam Rd Mandi', cityMandiName: 'Chennai Koyambedu Wholesale', cityMandiDistanceKm: 495, priceMultiplier: 1.12, arrivalPressure: -0.04 },
  { id: 'cuddalore', name: 'Cuddalore', nameTa: 'கடலூர்', lat: 11.7480, lng: 79.7714, defaultTempC: 34, defaultHumidity: 74, localMandiName: 'Cuddalore Central Market', cityMandiName: 'Puducherry Agri Hub', cityMandiDistanceKm: 24, priceMultiplier: 1.00, arrivalPressure: 0.08 },
  { id: 'dharmapuri', name: 'Dharmapuri', nameTa: 'தர்மபுரி', lat: 12.1211, lng: 78.1582, defaultTempC: 32, defaultHumidity: 58, localMandiName: 'Dharmapuri Uzhavar Sandhai', cityMandiName: 'Salem Shevapet Mandi', cityMandiDistanceKm: 68, priceMultiplier: 0.98, arrivalPressure: 0.14 },
  { id: 'dindigul', name: 'Dindigul', nameTa: 'திண்டுக்கல்', lat: 10.3673, lng: 77.9803, defaultTempC: 33, defaultHumidity: 62, localMandiName: 'Dindigul Anna Market', cityMandiName: 'Madurai Mattuthavani Mandi', cityMandiDistanceKm: 64, priceMultiplier: 1.00, arrivalPressure: 0.12 },
  { id: 'erode', name: 'Erode', nameTa: 'ஈரோடு', lat: 11.3410, lng: 77.7172, defaultTempC: 34, defaultHumidity: 55, localMandiName: 'Erode Netaji Daily Market', cityMandiName: 'Salem Shevapet Mandi', cityMandiDistanceKm: 62, priceMultiplier: 1.02, arrivalPressure: 0.08 },
  { id: 'kallakurichi', name: 'Kallakurichi', nameTa: 'கள்ளக்குறிச்சி', lat: 11.7384, lng: 78.9639, defaultTempC: 34, defaultHumidity: 60, localMandiName: 'Kallakurichi Agri Market', cityMandiName: 'Villupuram Wholesale Mandi', cityMandiDistanceKm: 68, priceMultiplier: 0.97, arrivalPressure: 0.13 },
  { id: 'kanchipuram', name: 'Kanchipuram', nameTa: 'காஞ்சிபுரம்', lat: 12.8342, lng: 79.7036, defaultTempC: 34, defaultHumidity: 70, localMandiName: 'Kanchipuram Main Mandi', cityMandiName: 'Chennai Koyambedu Market', cityMandiDistanceKm: 72, priceMultiplier: 1.09, arrivalPressure: 0.01 },
  { id: 'kanyakumari', name: 'Kanyakumari', nameTa: 'கன்னியாகுமரி', lat: 8.1833, lng: 77.4119, defaultTempC: 31, defaultHumidity: 78, localMandiName: 'Nagercoil Vadasery Market', cityMandiName: 'Trivandrum Chalai Hub', cityMandiDistanceKm: 72, priceMultiplier: 1.06, arrivalPressure: 0.03 },
  { id: 'karur', name: 'Karur', nameTa: 'கரூர்', lat: 10.9601, lng: 78.0766, defaultTempC: 35, defaultHumidity: 56, localMandiName: 'Karur Uzhavar Sandhai', cityMandiName: 'Trichy Gandhi Market', cityMandiDistanceKm: 82, priceMultiplier: 1.00, arrivalPressure: 0.09 },
  { id: 'krishnagiri', name: 'Krishnagiri', nameTa: 'கிருஷ்ணகிரி', lat: 12.5186, lng: 78.2137, defaultTempC: 30, defaultHumidity: 58, localMandiName: 'Krishnagiri Flower & Veg Hub', cityMandiName: 'Bengaluru KR Market', cityMandiDistanceKm: 92, priceMultiplier: 1.09, arrivalPressure: -0.05 },
  { id: 'madurai', name: 'Madurai', nameTa: 'மதுரை', lat: 9.9252, lng: 78.1198, defaultTempC: 35, defaultHumidity: 58, localMandiName: 'Madurai Central & Malligai Mandi', cityMandiName: 'Trichy Gandhi Market', cityMandiDistanceKm: 132, priceMultiplier: 1.06, arrivalPressure: 0.05 },
  { id: 'mayiladuthurai', name: 'Mayiladuthurai', nameTa: 'மயிலாடுதுறை', lat: 11.1018, lng: 79.6521, defaultTempC: 33, defaultHumidity: 72, localMandiName: 'Mayiladuthurai Daily Market', cityMandiName: 'Thanjavur Kamarajar Market', cityMandiDistanceKm: 70, priceMultiplier: 0.98, arrivalPressure: 0.11 },
  { id: 'nagapattinam', name: 'Nagapattinam', nameTa: 'நாகப்பட்டினம்', lat: 10.7672, lng: 79.8449, defaultTempC: 33, defaultHumidity: 77, localMandiName: 'Nagapattinam Town Mandi', cityMandiName: 'Thanjavur Wholesale Hub', cityMandiDistanceKm: 84, priceMultiplier: 0.99, arrivalPressure: 0.10 },
  { id: 'namakkal', name: 'Namakkal', nameTa: 'நாமக்கல்', lat: 11.2189, lng: 78.1674, defaultTempC: 34, defaultHumidity: 57, localMandiName: 'Namakkal Weekly Agri Hub', cityMandiName: 'Salem Shevapet Mandi', cityMandiDistanceKm: 52, priceMultiplier: 1.01, arrivalPressure: 0.08 },
  { id: 'nilgiris', name: 'Nilgiris', nameTa: 'நீலகிரி', lat: 11.4102, lng: 76.6950, defaultTempC: 19, defaultHumidity: 74, localMandiName: 'Ooty Municipal Market', cityMandiName: 'Mettupalayam Wholesale Hub', cityMandiDistanceKm: 52, priceMultiplier: 1.15, arrivalPressure: -0.06 },
  { id: 'perambalur', name: 'Perambalur', nameTa: 'பெரம்பலூர்', lat: 11.2342, lng: 78.8807, defaultTempC: 35, defaultHumidity: 59, localMandiName: 'Perambalur Onion & Veg Mandi', cityMandiName: 'Trichy Gandhi Market', cityMandiDistanceKm: 56, priceMultiplier: 0.97, arrivalPressure: 0.14 },
  { id: 'pudukkottai', name: 'Pudukkottai', nameTa: 'புதுக்கோட்டை', lat: 10.3833, lng: 78.8001, defaultTempC: 34, defaultHumidity: 63, localMandiName: 'Pudukkottai Daily Market', cityMandiName: 'Trichy Gandhi Market', cityMandiDistanceKm: 54, priceMultiplier: 0.99, arrivalPressure: 0.10 },
  { id: 'ramanathapuram', name: 'Ramanathapuram', nameTa: 'இராமநாதபுரம்', lat: 9.3639, lng: 78.8395, defaultTempC: 35, defaultHumidity: 70, localMandiName: 'Ramnad Chilli & Veg Mandi', cityMandiName: 'Madurai Central Mandi', cityMandiDistanceKm: 114, priceMultiplier: 1.02, arrivalPressure: 0.07 },
  { id: 'ranipet', name: 'Ranipet', nameTa: 'ராணிப்பேட்டை', lat: 12.9224, lng: 79.3326, defaultTempC: 34, defaultHumidity: 63, localMandiName: 'Ranipet Daily Mandi', cityMandiName: 'Chennai Koyambedu Market', cityMandiDistanceKm: 112, priceMultiplier: 1.06, arrivalPressure: 0.03 },
  { id: 'salem', name: 'Salem', nameTa: 'சேலம்', lat: 11.6643, lng: 78.1460, defaultTempC: 33, defaultHumidity: 57, localMandiName: 'Salem Shevapet Market', cityMandiName: 'Coimbatore Ukkadam Market', cityMandiDistanceKm: 165, priceMultiplier: 1.03, arrivalPressure: 0.09 },
  { id: 'sivaganga', name: 'Sivaganga', nameTa: 'சிவகங்கை', lat: 9.8433, lng: 78.4809, defaultTempC: 35, defaultHumidity: 60, localMandiName: 'Sivaganga Agri Market', cityMandiName: 'Madurai Mattuthavani Mandi', cityMandiDistanceKm: 48, priceMultiplier: 0.99, arrivalPressure: 0.10 },
  { id: 'tenkasi', name: 'Tenkasi', nameTa: 'தென்காசி', lat: 8.9594, lng: 77.3152, defaultTempC: 31, defaultHumidity: 69, localMandiName: 'Tenkasi Town Mandi', cityMandiName: 'Tirunelveli Nainarkulam', cityMandiDistanceKm: 56, priceMultiplier: 1.01, arrivalPressure: 0.06 },
  { id: 'thanjavur', name: 'Thanjavur', nameTa: 'தஞ்சாவூர்', lat: 10.7870, lng: 79.1378, defaultTempC: 34, defaultHumidity: 68, localMandiName: 'Thanjavur Kamarajar Market', cityMandiName: 'Trichy Gandhi Market', cityMandiDistanceKm: 58, priceMultiplier: 0.99, arrivalPressure: 0.14 },
  { id: 'theni', name: 'Theni', nameTa: 'தேனி', lat: 10.0104, lng: 77.4768, defaultTempC: 31, defaultHumidity: 64, localMandiName: 'Theni Allinagaram Market', cityMandiName: 'Madurai Central Mandi', cityMandiDistanceKm: 76, priceMultiplier: 1.02, arrivalPressure: 0.08 },
  { id: 'thoothukudi', name: 'Thoothukudi', nameTa: 'தூத்துக்குடி', lat: 8.7642, lng: 78.1348, defaultTempC: 34, defaultHumidity: 73, localMandiName: 'Thoothukudi Central Mandi', cityMandiName: 'Tirunelveli Nainarkulam', cityMandiDistanceKm: 52, priceMultiplier: 1.03, arrivalPressure: 0.06 },
  { id: 'tiruchirappalli', name: 'Tiruchirappalli', nameTa: 'திருச்சிராப்பள்ளி', lat: 10.7905, lng: 78.7047, defaultTempC: 35, defaultHumidity: 59, localMandiName: 'Trichy Gandhi Market', cityMandiName: 'Madurai Mattuthavani Mandi', cityMandiDistanceKm: 134, priceMultiplier: 1.04, arrivalPressure: 0.06 },
  { id: 'tirunelveli', name: 'Tirunelveli', nameTa: 'திருநெல்வேலி', lat: 8.7139, lng: 77.7567, defaultTempC: 34, defaultHumidity: 63, localMandiName: 'Nainarkulam Wholesale Market', cityMandiName: 'Madurai Central Mandi', cityMandiDistanceKm: 160, priceMultiplier: 1.01, arrivalPressure: 0.07 },
  { id: 'tirupathur', name: 'Tirupathur', nameTa: 'திருப்பத்தூர்', lat: 12.4962, lng: 78.5729, defaultTempC: 32, defaultHumidity: 59, localMandiName: 'Tirupathur Daily Market', cityMandiName: 'Vellore Nethaji Market', cityMandiDistanceKm: 88, priceMultiplier: 0.99, arrivalPressure: 0.10 },
  { id: 'tiruppur', name: 'Tiruppur', nameTa: 'திருப்பூர்', lat: 11.1085, lng: 77.3411, defaultTempC: 33, defaultHumidity: 58, localMandiName: 'Tiruppur Thennampalayam Mandi', cityMandiName: 'Coimbatore Ukkadam Market', cityMandiDistanceKm: 54, priceMultiplier: 1.07, arrivalPressure: 0.01 },
  { id: 'tiruvallur', name: 'Tiruvallur', nameTa: 'திருவள்ளூர்', lat: 13.1439, lng: 79.9086, defaultTempC: 34, defaultHumidity: 73, localMandiName: 'Tiruvallur Town Mandi', cityMandiName: 'Chennai Koyambedu Market', cityMandiDistanceKm: 44, priceMultiplier: 1.13, arrivalPressure: -0.02 },
  { id: 'tiruvannamalai', name: 'Tiruvannamalai', nameTa: 'திருவண்ணாமலை', lat: 12.2253, lng: 79.0747, defaultTempC: 34, defaultHumidity: 62, localMandiName: 'Tiruvannamalai Main Market', cityMandiName: 'Vellore Nethaji Market', cityMandiDistanceKm: 84, priceMultiplier: 0.98, arrivalPressure: 0.12 },
  { id: 'tiruvarur', name: 'Tiruvarur', nameTa: 'திருவாரூர்', lat: 10.7726, lng: 79.6365, defaultTempC: 33, defaultHumidity: 74, localMandiName: 'Tiruvarur Daily Market', cityMandiName: 'Thanjavur Kamarajar Market', cityMandiDistanceKm: 56, priceMultiplier: 0.97, arrivalPressure: 0.13 },
  { id: 'vellore', name: 'Vellore', nameTa: 'வேலூர்', lat: 12.9165, lng: 79.1325, defaultTempC: 34, defaultHumidity: 60, localMandiName: 'Vellore Nethaji Market', cityMandiName: 'Chennai Koyambedu Market', cityMandiDistanceKm: 138, priceMultiplier: 1.07, arrivalPressure: 0.02 },
  { id: 'viluppuram', name: 'Viluppuram', nameTa: 'விழுப்புரம்', lat: 11.9401, lng: 79.4861, defaultTempC: 34, defaultHumidity: 66, localMandiName: 'Viluppuram Agri Market', cityMandiName: 'Chennai Koyambedu Market', cityMandiDistanceKm: 162, priceMultiplier: 1.00, arrivalPressure: 0.09 },
  { id: 'virudhunagar', name: 'Virudhunagar', nameTa: 'விருதுநகர்', lat: 9.5680, lng: 77.9624, defaultTempC: 35, defaultHumidity: 58, localMandiName: 'Virudhunagar Spice & Veg Hub', cityMandiName: 'Madurai Central Mandi', cityMandiDistanceKm: 48, priceMultiplier: 1.01, arrivalPressure: 0.08 },
];

export function getDistrictById(id: string): DistrictInfo {
  return DISTRICTS.find((d) => d.id === id) ?? DISTRICTS.find((d) => d.id === 'dindigul')!;
}

export function findNearestDistrict(lat: number, lng: number): DistrictInfo {
  let best = DISTRICTS[0];
  let bestDist = Infinity;
  for (const d of DISTRICTS) {
    const dist = Math.hypot(d.lat - lat, d.lng - lng);
    if (dist < bestDist) {
      bestDist = dist;
      best = d;
    }
  }
  return best;
}

export function buildMarketNodesForDistrict(
  district: DistrictInfo,
  cropId: CropId,
  transportDelayHours: number
): MarketNode[] {
  const crop = CROPS[cropId];
  const baseLocalPrice = Math.round(crop.basePriceKg * district.priceMultiplier);
  const routeRiskForLong: RiskLevel =
    transportDelayHours >= 12 ? 'high' : transportDelayHours >= 6 ? 'medium' : 'low';
  const allCrops = Object.keys(CROPS) as CropId[];
  const realLocalMandi = getPrimaryRealMandiForDistrict(district.id);
  const localLat = realLocalMandi ? realLocalMandi.lat : district.lat + 0.025;
  const localLng = realLocalMandi ? realLocalMandi.lng : district.lng + 0.032;
  const localDistKm = realLocalMandi
    ? haversineKm(district.lat, district.lng, localLat, localLng)
    : 9;

  return [
    {
      id: 'local-mandi',
      name: realLocalMandi ? realLocalMandi.name : district.localMandiName,
      type: 'mandi',
      lat: localLat,
      lng: localLng,
      distanceKm: localDistKm,
      travelHours: Math.max(0.3, Number((localDistKm / 30).toFixed(1))),
      verified: true,
      rating: 4.5,
      phone: '+91 98421 10201',
      pricePerKg: baseLocalPrice,
      arrivalLevel: district.arrivalPressure > 0.12 ? 'high' : 'normal',
      cropsAccepted: allCrops,
      routeRisk: 'low',
    },
    {
      id: 'city-mandi',
      name: district.cityMandiName,
      type: 'mandi',
      lat: district.lat - 0.16,
      lng: district.lng + 0.14,
      distanceKm: district.cityMandiDistanceKm,
      travelHours: Math.max(1.8, Number((district.cityMandiDistanceKm / 34).toFixed(1))),
      verified: true,
      rating: 4.6,
      phone: '+91 98422 44019',
      pricePerKg: Math.round(baseLocalPrice * 1.32),
      arrivalLevel: 'low',
      cropsAccepted: allCrops,
      routeRisk: routeRiskForLong,
    },
    {
      id: 'cold-hub-1',
      name: `${district.name} AgriCool Cold Storage`,
      type: 'cold_storage',
      lat: district.lat + 0.045,
      lng: district.lng - 0.038,
      distanceKm: 12,
      travelHours: 0.6,
      verified: true,
      rating: 4.8,
      phone: '+91 94430 77812',
      capacityTons: 180,
      dailyCostPerCrate: Math.max(2, Math.round(crop.coldStoreCostPerKgPerDay * crop.crateKg)),
      cropsAccepted: allCrops,
      routeRisk: 'low',
    },
    {
      id: 'buyer-freshmart',
      name: 'FreshBasket Retail Direct',
      type: 'buyer',
      lat: district.lat - 0.035,
      lng: district.lng - 0.055,
      distanceKm: 18,
      travelHours: 0.9,
      verified: true,
      rating: 4.9,
      phone: '+91 97890 55102',
      pricePerKg: Math.round(baseLocalPrice * 1.24),
      pickupReady: true,
      cropsAccepted: allCrops,
      routeRisk: 'low',
    },
    {
      id: 'fpo-collective',
      name: `${district.name} GreenRoots FPO`,
      type: 'fpo',
      lat: district.lat + 0.072,
      lng: district.lng + 0.068,
      distanceKm: 26,
      travelHours: 1.2,
      verified: true,
      rating: 4.7,
      phone: '+91 94872 33011',
      pricePerKg: Math.round(baseLocalPrice * 1.18),
      pickupReady: true,
      cropsAccepted: allCrops,
      routeRisk: transportDelayHours >= 10 ? 'medium' : 'low',
    },
    {
      id: 'buyer-express',
      name: 'Kaveri Wholesale Traders',
      type: 'buyer',
      lat: district.lat - 0.095,
      lng: district.lng + 0.028,
      distanceKm: 41,
      travelHours: 1.7,
      verified: true,
      rating: 4.4,
      phone: '+91 98654 22190',
      pricePerKg: Math.round(baseLocalPrice * 1.28),
      pickupReady: false,
      cropsAccepted: allCrops,
      routeRisk: transportDelayHours >= 8 ? 'medium' : 'low',
    },
    {
      id: 'buyer-suspicious-demo',
      name: 'QuickCash Direct Agent (Unverified)',
      type: 'buyer',
      lat: district.lat + 0.055,
      lng: district.lng - 0.092,
      distanceKm: 29,
      travelHours: 1.3,
      verified: false,
      rating: 1.9,
      phone: '+91 99999 99900',
      pricePerKg: Math.round(baseLocalPrice * 1.62),
      pickupReady: true,
      cropsAccepted: allCrops,
      routeRisk: 'high',
    },
  ];
}
