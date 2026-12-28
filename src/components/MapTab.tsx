import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Phone, Navigation, Snowflake, Store, Handshake, AlertTriangle } from 'lucide-react';
import { DistrictInfo, Language, MarketNode } from '../types';

interface MapTabProps {
  district: DistrictInfo;
  marketNodes: MarketNode[];
  transportDelayHours: number;
  lang: Language;
}

export const MapTab: React.FC<MapTabProps> = ({
  district,
  marketNodes,
  transportDelayHours,
  lang,
}) => {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const [selected, setSelected] = useState<MarketNode>(marketNodes[0]);
  const [filter, setFilter] = useState<'all' | 'mandi' | 'cold_storage' | 'buyer'>('all');

  useEffect(() => {
    setSelected(marketNodes.find((n) => n.type === 'cold_storage') ?? marketNodes[0]);
  }, [district.id]);

  useEffect(() => {
    if (!mapRef.current || leafletRef.current) return;
    const map = L.map(mapRef.current, {
      center: [district.lat, district.lng],
      zoom: 10,
      zoomControl: false,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 18,
    }).addTo(map);
    L.control.zoom({ position: 'topright' }).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    leafletRef.current = map;

    return () => {
      map.remove();
      leafletRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = leafletRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    map.setView([district.lat, district.lng], 10);

    // Farmer Home marker
    const farmerIcon = L.divIcon({
      className: 'custom-farmer-pin',
      html: `<div style="width:34px;height:34px;border-radius:50%;background:#123526;border:3px solid #FDE68A;display:flex;align-items:center;justify-content:center;font-size:17px;box-shadow:0 4px 12px rgba(0,0,0,0.3);">🚜</div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 17],
    });
    L.marker([district.lat, district.lng], { icon: farmerIcon })
      .bindPopup(`<strong>Your Farm (${district.name})</strong>`)
      .addTo(group);

    const visibleNodes = marketNodes.filter((n) => {
      if (filter === 'all') return true;
      if (filter === 'buyer') return n.type === 'buyer' || n.type === 'fpo';
      return n.type === filter;
    });

    visibleNodes.forEach((node) => {
      const routeColor =
        node.routeRisk === 'high'
          ? '#DC2626'
          : node.routeRisk === 'medium'
          ? '#D97706'
          : '#059669';

      // Risk-colored route line from Farmer -> Node
      L.polyline(
        [
          [district.lat, district.lng],
          [node.lat, node.lng],
        ],
        {
          color: routeColor,
          weight: selected?.id === node.id ? 5 : 2.5,
          dashArray: node.routeRisk === 'high' ? '8,6' : undefined,
          opacity: 0.78,
        }
      ).addTo(group);

      const bg =
        node.type === 'cold_storage'
          ? '#0284C7'
          : node.type === 'mandi'
          ? '#D97706'
          : '#059669';
      const emoji =
        node.type === 'cold_storage'
          ? '❄️'
          : node.type === 'mandi'
          ? '🏪'
          : node.type === 'fpo'
          ? '🤝'
          : '🛒';

      const icon = L.divIcon({
        className: 'custom-node-pin',
        html: `<div style="width:32px;height:32px;border-radius:10px;background:${bg};border:2.5px solid #fff;display:flex;align-items:center;justify-content:center;font-size:15px;box-shadow:0 3px 10px rgba(0,0,0,0.28);">${emoji}</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([node.lat, node.lng], { icon }).addTo(group);
      marker.on('click', () => setSelected(node));
    });
  }, [district, marketNodes, filter, selected]);

  return (
    <div className="flex flex-col gap-3 pb-4">
      {/* Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-0.5">
        {[
          { id: 'all', label: 'All Sites' },
          { id: 'cold_storage', label: '❄️ Cold Store' },
          { id: 'mandi', label: '🏪 Mandis' },
          { id: 'buyer', label: '🛒 Buyers / FPO' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id as typeof filter)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-extrabold border transition ${
              filter === f.id
                ? 'bg-[#123526] text-white border-[#123526]'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Live Map Box */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-emerald-900/15 shadow-md bg-slate-200">
        <div ref={mapRef} className="h-[310px] w-full" />
        <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-white/95 backdrop-blur rounded-xl px-2.5 py-1.5 flex items-center justify-between text-[10px] font-extrabold shadow">
          <span className="text-emerald-700">━ Safe Route</span>
          <span className="text-amber-600">━ Watch Delay</span>
          <span className="text-red-600">┄ High Risk ({transportDelayHours}h)</span>
        </div>
      </div>

      {/* Selected Location Detail Card */}
      {selected && (
        <div className="bg-white rounded-2xl border-2 border-slate-200 p-4 shadow-sm flex flex-col gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 ${
                  selected.type === 'cold_storage'
                    ? 'bg-sky-600'
                    : selected.type === 'mandi'
                    ? 'bg-amber-600'
                    : 'bg-emerald-600'
                }`}
              >
                {selected.type === 'cold_storage' ? (
                  <Snowflake className="w-5 h-5" />
                ) : selected.type === 'mandi' ? (
                  <Store className="w-5 h-5" />
                ) : (
                  <Handshake className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 leading-tight">
                  {selected.name}
                </h3>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">
                  {selected.distanceKm} km away • ~{selected.travelHours}h travel
                </p>
              </div>
            </div>
            <span
              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase ${
                selected.routeRisk === 'high'
                  ? 'bg-red-100 text-red-700'
                  : selected.routeRisk === 'medium'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {selected.routeRisk} route
            </span>
          </div>

          <div className="flex items-center justify-between bg-[#F4F9F5] rounded-xl px-3 py-2 text-xs font-bold">
            {selected.type === 'cold_storage' ? (
              <>
                <span className="text-slate-600">Capacity: {selected.capacityTons} Tons</span>
                <span className="text-sky-800">₹{selected.dailyCostPerCrate}/crate/day</span>
              </>
            ) : (
              <>
                <span className="text-slate-600">
                  {selected.arrivalLevel === 'high' ? '⚠ High arrival rush' : 'Normal arrivals'}
                </span>
                <span className="text-emerald-800 text-sm font-black">
                  ₹{selected.pricePerKg}/kg
                </span>
              </>
            )}
          </div>

          {selected.routeRisk === 'high' && (
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl px-2.5 py-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {lang === 'ta'
                ? 'தாமதம் அதிகம் — காலை 6 மணிக்கு அனுப்பவும்!'
                : 'High delay risk on this route — dispatch early at 6 AM!'}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <a
              href={`tel:${selected.phone.replace(/\s/g, '')}`}
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-extrabold"
            >
              <Phone className="w-3.5 h-3.5" />
              {lang === 'ta' ? 'அழை' : 'Call Now'}
            </a>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold"
            >
              <Navigation className="w-3.5 h-3.5" />
              Directions
            </a>
          </div>
        </div>
      )}

      {/* Quick Tappable List */}
      <div className="flex flex-col gap-1.5">
        {marketNodes.map((n) => (
          <button
            key={n.id}
            onClick={() => setSelected(n)}
            className={`w-full text-left bg-white rounded-xl px-3 py-2.5 border flex items-center justify-between text-xs transition ${
              selected?.id === n.id
                ? 'border-emerald-600 bg-emerald-50/40'
                : 'border-slate-200'
            }`}
          >
            <span className="font-bold text-slate-900 truncate pr-2">
              {n.type === 'cold_storage' ? '❄️' : n.type === 'mandi' ? '🏪' : '🛒'}{' '}
              {n.name}
            </span>
            <span className="font-extrabold text-slate-600 shrink-0">
              {n.distanceKm} km
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
