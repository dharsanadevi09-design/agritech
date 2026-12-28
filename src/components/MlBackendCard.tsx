import React, { useEffect, useState } from 'react';
import { Cpu, RefreshCw, ArrowRight, CheckCircle2, Info } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  fetchMlPricePrediction,
  MlBackendResult,
  TENKASI_CHILLI_HISTORICAL,
} from '../api/mlBackendApi';
import { CropId, Language } from '../types';

interface MlBackendCardProps {
  lang: Language;
  activeCropId: CropId;
  activeDistrictId: string;
  onSelectTenkasiChilli: () => void;
}

export const MlBackendCard: React.FC<MlBackendCardProps> = ({
  lang,
  activeCropId,
  activeDistrictId,
  onSelectTenkasiChilli,
}) => {
  const [result, setResult] = useState<MlBackendResult | null>(null);
  const [loading, setLoading] = useState(false);

  const loadPrediction = async () => {
    setLoading(true);
    try {
      const data = await fetchMlPricePrediction('Green Chilli', 'Tenkasi');
      setResult(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPrediction();
  }, []);

  const isTargetSelected = activeCropId === 'chilli' && activeDistrictId === 'tenkasi';
  const chartData = TENKASI_CHILLI_HISTORICAL.recentSeries;

  return (
    <div className="bg-white rounded-2xl border-2 border-teal-200 p-3.5 shadow-sm flex flex-col gap-2.5">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center shrink-0">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-extrabold text-slate-900">
              {lang === 'ta'
                ? 'Python ML விலை மாதிரி (FastAPI)'
                : 'Python ML Price Model (FastAPI)'}
            </div>
            <div className="text-[10px] font-semibold text-slate-500">
              {lang === 'ta'
                ? 'தென்காசி பச்சை மிளகாய் • Linear Regression'
                : 'Tenkasi Green Chilli • Linear Regression'}
            </div>
          </div>
        </div>
        <button
          onClick={() => void loadPrediction()}
          className="w-7 h-7 rounded-full bg-slate-100 hover:bg-teal-100 text-slate-600 flex items-center justify-center shrink-0"
          title="Refresh ML prediction"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Status Pill */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span
          className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
            result?.connected
              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
              : 'bg-amber-50 text-amber-800 border border-amber-200'
          }`}
        >
          {result?.connected ? (
            <>
              <CheckCircle2 className="w-3 h-3" />
              {lang === 'ta' ? 'நேரடி FastAPI ML இணைப்பு' : 'Live FastAPI ML Connected'}
            </>
          ) : (
            <>
              <Info className="w-3 h-3" />
              {lang === 'ta' ? '2025 வரலாற்று தரவு (Render தயார்)' : '2025 Dataset Snapshot (Render Ready)'}
            </>
          )}
        </span>
        <span className="text-[9.5px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
          {TENKASI_CHILLI_HISTORICAL.rows} rows • {TENKASI_CHILLI_HISTORICAL.dateRange}
        </span>
      </div>

      {/* Prediction / Historical KPI Strip */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-slate-50 rounded-xl p-2 border border-slate-200">
          <div className="text-[9.5px] font-bold text-slate-500">
            {lang === 'ta' ? 'கடைசி விலை' : 'Last Price'}
          </div>
          <div className="text-sm font-black text-slate-900">
            ₹{result?.lastRecordedPriceKg ?? TENKASI_CHILLI_HISTORICAL.lastRecordedKg}/kg
          </div>
        </div>
        <div className="bg-teal-50 rounded-xl p-2 border border-teal-200">
          <div className="text-[9.5px] font-bold text-teal-800">
            {result?.connected
              ? lang === 'ta'
                ? 'ML கணிப்பு'
                : 'ML Predicted'
              : lang === 'ta'
              ? 'சராசரி விலை'
              : 'Median Rate'}
          </div>
          <div className="text-sm font-black text-teal-900">
            ₹{result?.predictedPriceKg ?? TENKASI_CHILLI_HISTORICAL.medianKg}/kg
          </div>
        </div>
        <div className="bg-slate-50 rounded-xl p-2 border border-slate-200">
          <div className="text-[9.5px] font-bold text-slate-500">
            {lang === 'ta' ? 'வரம்பு' : '2025 Range'}
          </div>
          <div className="text-xs font-black text-slate-800 mt-0.5">
            ₹{TENKASI_CHILLI_HISTORICAL.minKg}–₹{TENKASI_CHILLI_HISTORICAL.maxKg}
          </div>
        </div>
      </div>

      {/* Mini Real Dataset Trend Chart */}
      <div className="h-28 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis dataKey="date" tick={{ fontSize: 9.5 }} />
            <YAxis domain={[25, 85]} tick={{ fontSize: 9.5 }} unit="₹" />
            <Tooltip formatter={(val) => [`₹${val}/kg`, 'Historical Modal']} />
            <Line type="monotone" dataKey="priceKg" stroke="#0F766E" strokeWidth={2.5} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Live Prediction Metadata & Metrics if Connected */}
      {result?.connected && result.prediction && (
        <div className="flex flex-col gap-1.5 bg-teal-50 border border-teal-100 rounded-xl px-2.5 py-2">
          <div className="flex items-center justify-between text-[10px] font-bold text-teal-900 flex-wrap gap-1">
            <span>
              {lang === 'ta'
                ? `கடைசி பதிவு: ${result.prediction.last_recorded_date}`
                : `Last recorded: ${result.prediction.last_recorded_date}`}
            </span>
            <span>
              {lang === 'ta'
                ? `கணிப்பு தேதி: ${result.prediction.prediction_date}`
                : `Predicted for: ${result.prediction.prediction_date}`}
            </span>
          </div>
          {result.metrics && (
            <div className="flex flex-wrap gap-1.5 text-[10px] font-bold text-teal-900">
              {Object.entries(result.metrics).map(([k, v]) => (
                <span key={k} className="bg-white px-2 py-0.5 rounded-full border border-teal-200">
                  {k.toUpperCase()}: {typeof v === 'number' ? v.toFixed(2) : v}
                </span>
              ))}
            </div>
          )}
          <p className="text-[9.5px] font-medium text-teal-800 leading-snug">
            {lang === 'ta'
              ? 'குறிப்பு: இது 2025 வரலாற்று தரவின் சோதனை கணிப்பு; நேரடி சந்தை விலை அல்ல.'
              : result.prediction.note}
          </p>
        </div>
      )}

      {!result?.connected && result?.reason && (
        <p className="text-[10px] font-medium text-slate-500 leading-snug">
          {lang === 'ta'
            ? 'குறிப்பு: afrin-511/-agrisense-ai-backend Render-ல் deploy ஆனவுடன் Vercel-ல் ML_BACKEND_URL (அல்லது உள்ளூரில் VITE_ML_BACKEND_URL) சேர்க்கவும்.'
            : result.reason}
        </p>
      )}

      {!isTargetSelected && (
        <button
          onClick={onSelectTenkasiChilli}
          className="w-full py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
        >
          <span>
            {lang === 'ta'
              ? 'தென்காசி பச்சை மிளகாய் ML சோதி'
              : 'Load Tenkasi Green Chilli in Charts'}
          </span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
