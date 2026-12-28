import React, { useMemo, useState } from 'react';
import { Search, Star, SlidersHorizontal, MapPin, TrendingUp, Package } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { CropCategory, CropId, DistrictInfo, Language } from '../types';
import { CROP_LIST } from '../data/agriData';
import { ProduceArtwork } from './ProduceArtwork';
import { tBadge, tCategory, tSeason } from '../utils/i18nHelpers';

interface MarketTabProps {
  district: DistrictInfo;
  selectedCropId: CropId;
  lang: Language;
  onSelectCrop: (cropId: CropId) => void;
  onOpenDistrictSwitcher: () => void;
}

const CATEGORIES: { id: 'all' | CropCategory; label: { en: string; ta: string } }[] = [
  { id: 'all', label: { en: 'All Produce', ta: 'அனைத்தும்' } },
  { id: 'vegetable', label: { en: 'Vegetables', ta: 'காய்கறி' } },
  { id: 'fruit', label: { en: 'Fruits', ta: 'பழங்கள்' } },
  { id: 'flower', label: { en: 'Flowers', ta: 'பூக்கள்' } },
];

export const MarketTab: React.FC<MarketTabProps> = ({
  district,
  selectedCropId,
  lang,
  onSelectCrop,
  onOpenDistrictSwitcher,
}) => {
  const [category, setCategory] = useState<'all' | CropCategory>('all');
  const [search, setSearch] = useState('');
  const [seasonFilter, setSeasonFilter] = useState<string>('All');
  const [priceSort, setPriceSort] = useState<'demand' | 'price_high' | 'price_low' | 'shelf'>('demand');

  const filteredCrops = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = CROP_LIST.filter((c) => {
      if (category !== 'all' && c.category !== category) return false;
      if (seasonFilter !== 'All' && c.season !== seasonFilter) return false;
      if (q) {
        const match =
          c.name.en.toLowerCase().includes(q) ||
          c.name.ta.toLowerCase().includes(q) ||
          c.tanglish.some((k) => k.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });

    const priceOf = (c: (typeof CROP_LIST)[number]) => Math.round(c.basePriceKg * district.priceMultiplier);
    if (priceSort === 'price_high') return [...list].sort((a, b) => priceOf(b) - priceOf(a));
    if (priceSort === 'price_low') return [...list].sort((a, b) => priceOf(a) - priceOf(b));
    if (priceSort === 'shelf') return [...list].sort((a, b) => b.shelfLifeColdDays - a.shelfLifeColdDays);
    return [...list].sort((a, b) => b.ratedCount - a.ratedCount);
  }, [category, search, seasonFilter, priceSort, district.priceMultiplier]);

  // Live Chart Data: Compare top 6 filtered crops by mandi ₹/kg & cold shelf-life
  const chartData = useMemo(
    () =>
      filteredCrops.slice(0, 6).map((c) => ({
        name: c.name.en.split(' ')[0],
        price: Math.round(c.basePriceKg * district.priceMultiplier),
        coldDays: c.shelfLifeColdDays,
        ambientDays: c.shelfLifeAmbientDays,
        color: c.category === 'flower' ? '#0D9488' : c.category === 'fruit' ? '#D97706' : '#2D6A4F',
      })),
    [filteredCrops, district.priceMultiplier]
  );

  return (
    <div className="flex flex-col gap-3.5 pb-4">
      {/* Farmers' Market Clean Header (inspired by reference design) */}
      <div className="bg-white/95 rounded-3xl border border-[#DCE6D5] p-3.5 shadow-sm flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-slate-900 tracking-tight leading-none">
              {lang === 'ta' ? 'உழவர் சந்தை' : 'Farmers’ Market'}
            </h2>
            <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
              {lang === 'ta'
                ? `${CROP_LIST.length} பயிர்கள் • பழங்கள், காய்கறிகள் & பூக்கள்`
                : `${CROP_LIST.length} Crops • Vegetables, Fruits & Flowers`}
            </p>
          </div>
          <button
            onClick={onOpenDistrictSwitcher}
            className="inline-flex items-center gap-1.5 bg-[#E6F0DA] hover:bg-[#D9E8C8] text-[#1E3A1E] text-[11px] font-extrabold px-3 py-1.5 rounded-full transition"
          >
            <MapPin className="w-3.5 h-3.5" />
            {lang === 'ta' ? district.nameTa : district.name}
          </button>
        </div>

        {/* Rounded Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              lang === 'ta'
                ? 'தக்காளி, மாம்பழம், மல்லிகை தேடவும்...'
                : 'Search tomato, mango, jasmine, rose...'
            }
            className="w-full bg-[#F7F9F4] border border-[#DCE6D5] focus:border-[#557A46] outline-none rounded-full pl-9 pr-4 py-2.5 text-xs font-semibold text-slate-900"
          />
        </div>

        {/* Sage-Green Category Filter Pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold transition ${
                  active
                    ? 'bg-[#7A9A58] text-white shadow-sm'
                    : 'bg-[#F1F5EC] text-slate-600 hover:bg-[#E4ECD9]'
                }`}
              >
                {cat.label[lang]}
              </button>
            );
          })}
        </div>

        {/* Compact Season & Sort Row */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-1 overflow-x-auto">
            {['All', 'Summer', 'Winter', 'Monsoon'].map((s) => (
              <button
                key={s}
                onClick={() => setSeasonFilter(s)}
                className={`shrink-0 text-[10px] font-bold px-2.5 py-1 rounded-full border transition ${
                  seasonFilter === s
                    ? 'bg-[#E6F0DA] border-[#7A9A58] text-[#2F4F1F]'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                {tSeason(s, lang)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={priceSort}
              onChange={(e) => setPriceSort(e.target.value as typeof priceSort)}
              className="text-[10.5px] font-extrabold text-slate-700 bg-slate-100 rounded-full px-2 py-1 outline-none"
            >
              <option value="demand">{lang === 'ta' ? 'அதிக தேவை' : 'Top Demand'}</option>
              <option value="price_high">{lang === 'ta' ? '₹ அதிகம்→குறைவு' : '₹ High→Low'}</option>
              <option value="price_low">{lang === 'ta' ? '₹ குறைவு→அதிகம்' : '₹ Low→High'}</option>
              <option value="shelf">{lang === 'ta' ? 'நீண்ட ஆயுள்' : 'Longest Life'}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Live Category Price Chart (Recharts!) */}
      {chartData.length > 0 && (
        <div className="bg-white/95 rounded-2xl border border-[#DCE6D5] p-3.5 shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-[#557A46]" />
              {lang === 'ta'
                ? `${district.nameTa} மண்டி விலை (₹/கிலோ)`
                : `Live ${district.name} Mandi Rates (₹/kg)`}
            </span>
            <span className="text-[10px] font-bold text-[#476B2C] bg-[#E6F0DA] px-2 py-0.5 rounded-full">
              {filteredCrops.length} {lang === 'ta' ? 'பொருட்கள்' : 'items'}
            </span>
          </div>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E9DF" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 700 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(val) => [`₹${val}/kg`, 'Mandi Rate']} />
                <Bar dataKey="price" radius={[7, 7, 0, 0]}>
                  {chartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Clean White Studio Produce Grid (2-column mobile market layout) */}
      <div className="grid grid-cols-2 gap-2.5">
        {filteredCrops.map((crop) => {
          const livePrice = Math.round(crop.basePriceKg * district.priceMultiplier);
          const isSelected = crop.id === selectedCropId;
          return (
            <button
              key={crop.id}
              onClick={() => onSelectCrop(crop.id)}
              className={`text-left bg-white rounded-2xl p-2.5 border-2 shadow-sm hover:shadow-md active:scale-[0.98] transition flex flex-col gap-1.5 ${
                isSelected ? 'border-[#557A46] ring-2 ring-[#DCE8CD]' : 'border-[#EAEFE4]'
              }`}
            >
              {/* Clean Studio Image Box */}
              <div className="w-full h-24 rounded-xl bg-white flex items-center justify-center overflow-hidden border border-slate-100 p-1">
                <ProduceArtwork cropId={crop.id} className="w-full h-full" />
              </div>

              {/* Name + Price */}
              <div className="flex items-start justify-between gap-1 mt-0.5">
                <div className="min-w-0">
                  <div className="text-[12.5px] font-extrabold text-slate-900 truncate leading-tight">
                    {crop.name[lang]}
                  </div>
                  <div className="text-[10px] font-semibold text-slate-400 capitalize">
                    {tCategory(crop.category, lang)} • {tSeason(crop.season, lang)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[13px] font-black text-slate-900">
                    ₹{livePrice}
                  </div>
                  <div className="text-[9px] font-bold text-slate-400 -mt-0.5">
                    {lang === 'ta' ? '/கிலோ' : '/kg'}
                  </div>
                </div>
              </div>

              <p className="text-[10px] text-slate-500 line-clamp-2 leading-snug">
                {crop.description[lang]}
              </p>

              {/* Rating + Shelf-life + Sage Badge (matching screenshot!) */}
              <div className="flex items-center justify-between pt-1 mt-auto border-t border-slate-100">
                <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-slate-700">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {crop.rating.toFixed(1)}
                  <span className="text-slate-400 font-semibold">
                    ({crop.ratedCount})
                  </span>
                </span>
                <span className="text-[9px] font-extrabold bg-[#8EA86C] text-white px-2 py-0.5 rounded-md truncate max-w-[78px]">
                  {tBadge(crop.badge, lang)}
                </span>
              </div>

              <div className="flex items-center justify-between text-[9.5px] font-bold text-slate-500">
                <span className="inline-flex items-center gap-0.5">
                  <Package className="w-2.5 h-2.5" />
                  {crop.shelfLifeAmbientDays}
                  {lang === 'ta' ? 'நாள்' : 'd'} → {crop.shelfLifeColdDays}
                  {lang === 'ta' ? 'நாள்' : 'd'}
                </span>
                <span className="text-[#476B2C] font-extrabold">
                  {lang === 'ta' ? 'சார்ட் →' : 'Charts →'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {filteredCrops.length === 0 && (
        <div className="bg-white rounded-2xl p-6 text-center text-xs font-bold text-slate-500 border border-slate-200">
          {lang === 'ta'
            ? `"${search}" பொருள் கிடைக்கவில்லை. "தக்காளி", "மாம்பழம்" அல்லது "மல்லிகை" என தேடவும்.`
            : `No produce matched "${search}". Try "tomato", "mango", or "jasmine".`}
        </div>
      )}
    </div>
  );
};
