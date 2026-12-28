import React from 'react';
import {
  CloudRain,
  CloudLightning,
  Cloud,
  Sun,
  AlertTriangle,
  CheckCircle2,
  Volume2,
  CalendarDays,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { DailyWeatherForecast, Language, WeatherForecastBundle } from '../types';
import { speakText } from '../services/speech';

interface WeatherForecastCardProps {
  bundle: WeatherForecastBundle;
  districtName: string;
  lang: Language;
  showChart?: boolean;
}

const WeatherIcon: React.FC<{ condition: DailyWeatherForecast['condition']; className?: string }> = ({
  condition,
  className = 'w-5 h-5',
}) => {
  if (condition === 'storm') return <CloudLightning className={`${className} text-purple-600`} />;
  if (condition === 'rain') return <CloudRain className={`${className} text-sky-600`} />;
  if (condition === 'cloudy') return <Cloud className={`${className} text-slate-500`} />;
  return <Sun className={`${className} text-amber-500`} />;
};

export const WeatherForecastCard: React.FC<WeatherForecastCardProps> = ({
  bundle,
  districtName,
  lang,
  showChart = false,
}) => {
  const isHigh = bundle.severity === 'high';
  const isMed = bundle.severity === 'medium';

  const bannerClass = isHigh
    ? 'bg-red-50 border-red-400 text-red-950'
    : isMed
    ? 'bg-amber-50 border-amber-400 text-amber-950'
    : 'bg-emerald-50 border-emerald-400 text-emerald-950';

  const badgeClass = isHigh
    ? 'bg-red-600 text-white'
    : isMed
    ? 'bg-amber-500 text-slate-950'
    : 'bg-emerald-600 text-white';

  const chartData = bundle.days.map((d) => ({
    name: lang === 'ta' ? d.dayLabelTa : d.dayLabel,
    rainPct: d.rainProbPct,
    tempC: d.maxTempC,
  }));

  const handleSpeakAlert = () => {
    speakText(`${bundle.alertTitle[lang]}. ${bundle.alertMessage[lang]}`, lang);
  };

  return (
    <div className="bg-white/95 rounded-2xl border border-slate-200 p-3.5 shadow-sm flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <CalendarDays className="w-4 h-4 text-emerald-700" />
          <span className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
            {lang === 'ta' ? '7-நாள் வானிலை அபாயம்' : '7-Day Weather Risk'}
          </span>
        </div>
        <span
          className={`text-[9.5px] font-extrabold px-2 py-0.5 rounded-full ${
            bundle.source === 'live'
              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
              : 'bg-amber-100 text-amber-800 border border-amber-200'
          }`}
        >
          {bundle.source === 'live'
            ? lang === 'ta'
              ? '● நேரடி Open-Meteo'
              : '● LIVE Open-Meteo'
            : lang === 'ta'
            ? 'சேமித்தது'
            : 'Cached'}{' '}
          • {districtName}
        </span>
      </div>

      {/* SMART DISPATCH ALERT BANNER */}
      <div className={`rounded-2xl border-2 p-3 flex flex-col gap-1.5 ${bannerClass}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {bundle.severity === 'low' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            ) : (
              <AlertTriangle
                className={`w-4 h-4 shrink-0 ${isHigh ? 'text-red-600' : 'text-amber-600'}`}
              />
            )}
            <span className="text-[12.5px] font-black leading-tight">
              {bundle.alertTitle[lang]}
            </span>
            <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-full uppercase ${badgeClass}`}>
              {isHigh
                ? lang === 'ta'
                  ? 'செயல்படு'
                  : 'Action'
                : isMed
                ? lang === 'ta'
                  ? 'கவனம்'
                  : 'Watch'
                : lang === 'ta'
                ? 'பாதுகாப்பு'
                : 'Safe'}
            </span>
          </div>
          <button
            onClick={handleSpeakAlert}
            className="inline-flex items-center gap-1 text-[10px] font-bold bg-white/90 hover:bg-white text-slate-900 px-2 py-1 rounded-full border border-black/10 shrink-0"
          >
            <Volume2 className="w-3 h-3" />
            {lang === 'ta' ? 'கேள்' : 'Hear'}
          </button>
        </div>
        <p className="text-[11.5px] font-semibold leading-snug opacity-90">
          {bundle.alertMessage[lang]}
        </p>
        <div className="text-[10.5px] font-extrabold mt-0.5 flex items-center gap-1">
          <span>
            {lang === 'ta' ? '✅ சிறந்த அனுப்பும் நாள்:' : '✅ Best Dispatch:'}
          </span>
          <span className="underline">
            {lang === 'ta' ? bundle.bestDispatchDayTa : bundle.bestDispatchDay}
          </span>
        </div>
      </div>

      {/* 7-Day Horizontal Risk Strip */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {bundle.days.map((day) => {
          const isHazard = bundle.hazardDay?.date === day.date && day.risk !== 'low';
          return (
            <div
              key={day.date}
              className={`min-w-[60px] flex-1 rounded-xl p-2 text-center border flex flex-col items-center gap-1 transition ${
                day.risk === 'high'
                  ? 'bg-red-50 border-red-400'
                  : day.risk === 'medium'
                  ? 'bg-amber-50 border-amber-300'
                  : 'bg-slate-50 border-slate-200'
              } ${isHazard ? 'ring-2 ring-red-300/60' : ''}`}
            >
              <span className="text-[10px] font-extrabold text-slate-700">
                {lang === 'ta' ? day.dayLabelTa : day.dayLabel}
              </span>
              <WeatherIcon condition={day.condition} className="w-5 h-5" />
              <span className="text-xs font-black text-slate-900 leading-none">
                {day.maxTempC}°C
              </span>
              <span
                className={`text-[9.5px] font-bold leading-none ${
                  day.rainProbPct >= 60
                    ? 'text-sky-700 font-extrabold'
                    : 'text-slate-500'
                }`}
              >
                💧{day.rainProbPct}%
              </span>
              <span
                className={`w-2 h-2 rounded-full ${
                  day.risk === 'high'
                    ? 'bg-red-500'
                    : day.risk === 'medium'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Optional Dual-Axis Temp & Rain Risk Chart */}
      {showChart && (
        <div className="pt-1 border-t border-slate-100">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-extrabold text-slate-700">
              {lang === 'ta'
                ? 'மழை வாய்ப்பு (%) vs அதிகபட்ச வெப்பம் (°C)'
                : 'Rain Probability (%) vs Max Heat (°C)'}
            </span>
            <div className="flex gap-2 text-[9.5px] font-bold">
              <span className="text-sky-600">■ {lang === 'ta' ? 'மழை %' : 'Rain %'}</span>
              <span className="text-orange-600">● {lang === 'ta' ? 'வெப்பம் °C' : 'Temp °C'}</span>
            </div>
          </div>
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 5, right: -14, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 700 }} />
                <YAxis yAxisId="rain" domain={[0, 100]} tick={{ fontSize: 9.5 }} unit="%" />
                <YAxis yAxisId="temp" orientation="right" domain={[18, 44]} tick={{ fontSize: 9.5 }} unit="°" />
                <Tooltip />
                <Bar yAxisId="rain" dataKey="rainPct" name="Rain %" fill="#38BDF8" radius={[6, 6, 0, 0]} />
                <Line yAxisId="temp" type="monotone" dataKey="tempC" name="Max Temp °C" stroke="#EA580C" strokeWidth={2.8} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};
