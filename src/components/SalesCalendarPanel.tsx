import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Language, SalesLedgerEntry } from '../types';
import { CROPS } from '../data/agriData';

interface SalesCalendarPanelProps {
  ledger: SalesLedgerEntry[];
  lang: Language;
  onClose?: () => void;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const SalesCalendarPanel: React.FC<SalesCalendarPanelProps> = ({
  ledger,
  lang,
  onClose,
}) => {
  const today = new Date();
  const [view, setView] = useState<'day' | 'month' | 'year'>('month');
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth()); // 0-indexed
  const [selectedDate, setSelectedDate] = useState(today.toISOString().slice(0, 10));

  const dayTotals = useMemo(() => {
    const map: Record<string, { net: number; kg: number; count: number; entries: SalesLedgerEntry[] }> = {};
    for (const e of ledger) {
      if (!map[e.date]) map[e.date] = { net: 0, kg: 0, count: 0, entries: [] };
      map[e.date].net += e.netProfit;
      map[e.date].kg += e.qtyKg;
      map[e.date].count += 1;
      map[e.date].entries.push(e);
    }
    return map;
  }, [ledger]);

  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const monthEntries = useMemo(
    () => ledger.filter((e) => e.date.startsWith(monthPrefix)),
    [ledger, monthPrefix]
  );
  const yearEntries = useMemo(
    () => ledger.filter((e) => e.date.startsWith(`${year}-`)),
    [ledger, year]
  );

  const monthNet = monthEntries.reduce((s, e) => s + e.netProfit, 0);
  const monthKg = monthEntries.reduce((s, e) => s + e.qtyKg, 0);
  const yearNet = yearEntries.reduce((s, e) => s + e.netProfit, 0);
  const yearKg = yearEntries.reduce((s, e) => s + e.qtyKg, 0);

  const selectedDayInfo = dayTotals[selectedDate];

  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const yearlyData = useMemo(() => {
    return MONTH_SHORT.map((label, idx) => {
      const pfx = `${year}-${String(idx + 1).padStart(2, '0')}`;
      const net = ledger
        .filter((e) => e.date.startsWith(pfx))
        .reduce((s, e) => s + e.netProfit, 0);
      return { month: label, net };
    });
  }, [ledger, year]);

  const stepMonth = (dir: -1 | 1) => {
    const dt = new Date(year, month + dir, 1);
    setYear(dt.getFullYear());
    setMonth(dt.getMonth());
  };

  return (
    <div className="glass-card-strong rounded-3xl p-4 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-emerald-700" />
          <h3 className="text-sm font-black text-slate-900">
            {lang === 'ta' ? 'விற்பனை காலண்டர்' : 'Sales Calendar'}
          </h3>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/80 flex items-center justify-center text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Day / Month / Year Switch */}
      <div className="grid grid-cols-3 gap-1 bg-white/60 p-1 rounded-2xl border border-white/80">
        {(['day', 'month', 'year'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setView(tab)}
            className={`py-1.5 rounded-xl text-[11px] font-extrabold transition ${
              view === tab ? 'bg-[#123526] text-white shadow' : 'text-slate-600'
            }`}
          >
            {tab === 'day'
              ? lang === 'ta'
                ? 'நாள்'
                : 'Day'
              : tab === 'month'
              ? lang === 'ta'
                ? 'மாதம்'
                : 'Month'
              : lang === 'ta'
              ? 'ஆண்டு'
              : 'Year'}
          </button>
        ))}
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="bg-emerald-50/85 border border-emerald-200 rounded-2xl p-2">
          <div className="text-[10px] font-bold text-emerald-800">
            {view === 'year'
              ? `${year} ${lang === 'ta' ? 'மொத்தம்' : 'Total'}`
              : view === 'day'
              ? selectedDate
              : `${MONTH_SHORT[month]} ${year}`}
          </div>
          <div className="text-base font-black text-emerald-900">
            ₹
            {(view === 'year'
              ? yearNet
              : view === 'day'
              ? selectedDayInfo?.net ?? 0
              : monthNet
            ).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="bg-white/75 border border-white/80 rounded-2xl p-2">
          <div className="text-[10px] font-bold text-slate-500">
            {lang === 'ta' ? 'விற்ற அளவு' : 'Sold Qty'}
          </div>
          <div className="text-base font-black text-slate-900">
            {(view === 'year'
              ? yearKg
              : view === 'day'
              ? selectedDayInfo?.kg ?? 0
              : monthKg
            ).toLocaleString('en-IN')}{' '}
            kg
          </div>
        </div>
      </div>

      {/* Month Grid */}
      {(view === 'month' || view === 'day') && (
        <>
          <div className="flex items-center justify-between px-1">
            <button
              onClick={() => stepMonth(-1)}
              className="w-7 h-7 rounded-full bg-white/80 flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-black text-slate-900">
              {MONTH_SHORT[month]} {year}
            </span>
            <button
              onClick={() => stepMonth(1)}
              className="w-7 h-7 rounded-full bg-white/80 flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-500">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <div key={i}>{d}</div>
            ))}
            {Array.from({ length: firstDayOffset }).map((_, i) => (
              <div key={`e-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const iso = `${monthPrefix}-${String(day).padStart(2, '0')}`;
              const info = dayTotals[iso];
              const isSel = selectedDate === iso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    setSelectedDate(iso);
                    setView('day');
                  }}
                  className={`h-9 rounded-xl flex flex-col items-center justify-center text-[11px] font-extrabold transition ${
                    isSel
                      ? 'bg-[#123526] text-white shadow'
                      : info
                      ? 'bg-emerald-100/90 text-emerald-900 border border-emerald-300'
                      : 'bg-white/55 text-slate-700'
                  }`}
                >
                  <span>{day}</span>
                  {info && (
                    <span
                      className={`text-[8px] leading-none font-black ${
                        isSel ? 'text-amber-300' : 'text-emerald-700'
                      }`}
                    >
                      ₹{info.net >= 1000 ? `${(info.net / 1000).toFixed(1)}k` : info.net}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Selected Day Entries */}
      {view === 'day' && (
        <div className="flex flex-col gap-1.5">
          {selectedDayInfo?.entries?.length ? (
            selectedDayInfo.entries.map((e) => {
              const crop = CROPS[e.cropId];
              return (
                <div
                  key={e.id}
                  className="bg-white/75 rounded-xl px-3 py-2 border border-white/80 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-lg">{crop.emoji}</span>
                    <div className="min-w-0">
                      <div className="font-extrabold text-slate-900 truncate">
                        {lang === 'ta' ? crop.name.ta : crop.name.en} • {e.qtyKg} kg
                      </div>
                      <div className="text-[10px] font-semibold text-slate-500 truncate">
                        {e.buyerName}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-black text-emerald-800">
                      ₹{e.netProfit.toLocaleString('en-IN')}
                    </div>
                    <div className="text-[9px] font-bold text-emerald-700">Order Placed</div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center text-xs font-semibold text-slate-500 py-2">
              {lang === 'ta' ? 'இந்த நாளில் விற்பனை இல்லை' : 'No sales on this day'}
            </div>
          )}
        </div>
      )}

      {/* Year Bar Chart */}
      {view === 'year' && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1">
            <button
              onClick={() => setYear((y) => y - 1)}
              className="w-7 h-7 rounded-full bg-white/80 flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-black text-slate-900">{year}</span>
            <button
              onClick={() => setYear((y) => y + 1)}
              className="w-7 h-7 rounded-full bg-white/80 flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yearlyData} margin={{ top: 6, right: 6, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,23,42,0.1)" />
                <XAxis dataKey="month" tick={{ fontSize: 9.5 }} />
                <YAxis tick={{ fontSize: 9.5 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Net Profit']} />
                <Bar dataKey="net" fill="#059669" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};
