import React from 'react';
import {
  Users,
  Package,
  CalendarDays,
  MapPin,
  User,
  Cpu,
  ArrowRight,
  Database,
} from 'lucide-react';
import { Language } from '../types';
import { isSupabaseConfigured } from '../lib/supabaseClient';

export type MoreSection = 'orders' | 'buyers' | 'calendar' | 'map' | 'ml' | 'profile';

interface MoreMenuProps {
  lang: Language;
  pendingOrdersCount: number;
  onSelect: (section: MoreSection) => void;
}

export const MoreMenu: React.FC<MoreMenuProps> = ({
  lang,
  pendingOrdersCount,
  onSelect,
}) => {
  const items: {
    id: MoreSection;
    title: { en: string; ta: string };
    sub: { en: string; ta: string };
    icon: React.ReactNode;
    badge?: string;
  }[] = [
    {
      id: 'orders',
      title: { en: 'Stock & Orders', ta: 'இருப்பு & ஆர்டர்கள்' },
      sub: { en: 'Add crops, store, confirm sales', ta: 'பயிர் சேர், சேமி, விற்பனை உறுதி' },
      icon: <Package className="w-6 h-6 text-emerald-700" />,
      badge: pendingOrdersCount > 0 ? String(pendingOrdersCount) : undefined,
    },
    {
      id: 'buyers',
      title: { en: 'Buyer Matching (Demo)', ta: 'வாங்குபவர் (Demo)' },
      sub: { en: 'Sample buyers & scam check', ta: 'மாதிரி வாங்குபவர்கள்' },
      icon: <Users className="w-6 h-6 text-amber-700" />,
      badge: 'DEMO',
    },
    {
      id: 'calendar',
      title: { en: 'Sales Calendar', ta: 'விற்பனை காலண்டர்' },
      sub: { en: 'Day / Month / Year totals', ta: 'நாள் / மாதம் / ஆண்டு' },
      icon: <CalendarDays className="w-6 h-6 text-indigo-700" />,
    },
    {
      id: 'map',
      title: { en: 'Real Mandi Map', ta: 'உண்மையான மண்டி வரைபடம்' },
      sub: { en: '21 TN mandis & live OSM', ta: '21 மண்டிகள் & அருகில் சந்தை' },
      icon: <MapPin className="w-6 h-6 text-teal-700" />,
    },
    {
      id: 'ml',
      title: { en: 'Live ML & Prices', ta: 'நேரடி ML & விலை' },
      sub: { en: 'FastAPI model & 2025 rates', ta: 'Python ML & 2025 தரவு' },
      icon: <Cpu className="w-6 h-6 text-sky-700" />,
    },
    {
      id: 'profile',
      title: { en: 'Profile & Settings', ta: 'கணக்கு & அமைப்புகள்' },
      sub: { en: 'District, saved history, reset', ta: 'மாவட்டம் & வரலாறு' },
      icon: <User className="w-6 h-6 text-slate-700" />,
    },
  ];

  return (
    <div className="flex flex-col gap-2.5 pb-4">
      <h2 className="text-lg font-black text-slate-900 px-1">
        {lang === 'ta' ? 'மேலும்' : 'More'}
      </h2>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onSelect(item.id)}
          className="glass-card-strong rounded-2xl p-3.5 flex items-center justify-between gap-3 text-left transition active:scale-[0.98]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/85 flex items-center justify-center shrink-0 shadow-sm">
              {item.icon}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black text-slate-950 truncate">
                  {item.title[lang]}
                </span>
                {item.badge && (
                  <span
                    className={`text-[9.5px] font-black px-1.5 py-0.5 rounded-full ${
                      item.badge === 'DEMO'
                        ? 'bg-amber-200 text-amber-950'
                        : 'bg-emerald-700 text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
              <div className="text-xs font-semibold text-slate-600 truncate">
                {item.sub[lang]}
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 shrink-0" />
        </button>
      ))}

      <div className="glass-card rounded-2xl px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-slate-700 mt-1">
        <Database className="w-4 h-4 text-emerald-700 shrink-0" />
        <span>
          {isSupabaseConfigured
            ? lang === 'ta'
              ? 'Supabase இணைக்கப்பட்டது'
              : 'Supabase configured'
            : lang === 'ta'
            ? 'உள்ளூர் சேமிப்பு (Demo local mode)'
            : 'Local browser storage active (Supabase env optional)'}
        </span>
      </div>
    </div>
  );
};
