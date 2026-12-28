import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Phone, Navigation, AlertTriangle, MapPin, ShieldCheck, ShieldAlert } from 'lucide-react';
import { DistrictInfo, Language, LocationPermissionState, MarketNode } from '../types';
import {
  buildMapPinHtml,
  ColdStorageScene,
  MandiMarketScene,
  BuyerHandshakeScene,
} from './AgriIllustrations';
import { tRisk } from '../utils/i18nHelpers';

interface MapTabProps {
  district: DistrictInfo;
  marketNodes: MarketNode[];
  transportDelayHours: number;
  lang: Language;
  locationPerm: LocationPermissionState;
  userCoords: { lat: number; lng: number } | null;
  onRequestLocation: () => void;
}

export const MapTab: React.FC<MapTabProps> = ({
  district,
  marketNodes,
  transportDelayHours,
  lang,
  locationPerm,
  userCoords,
  onRequestLocation,
}) => {
  const locationEnabled = locationPerm === 'while_using' || locationPerm === 'only_this_time';
  const mapRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const [selected, setSelected] = useState<MarketNode>(marketNodes[0]);
  const [filter, setFilter] = useState<'all' | 'mandi' | 'cold_storage' | 'buyer'>('all');

  useEffect(() => {
    setSelected(marketNodes.find((n) => n.type === 'cold_storage') ?? marketNodes[0]);
  }, [district.id]);

  useEffect(() => {
    if (!locationEnabled || !mapRef.current || leafletRef.current) return;
    const centerLat = userCoords?.lat ?? district.lat;
    const centerLng = userCoords?.lng ?? district.lng;
    const map = L.map(mapRef.current, {
      center: [centerLat, centerLng],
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
  }, [locationEnabled]);

  useEffect(() => {
    const map = leafletRef.current;
    const group = layerGroupRef.current;
    if (!locationEnabled || !map || !group) return;

    const farmLat = userCoords?.lat ?? district.lat;
    const farmLng = userCoords?.lng ?? district.lng;
    group.clearLayers();
    map.setView([farmLat, farmLng], 10);

    // Farmer Home marker (uses live GPS if available!)
    const farmerIcon = L.divIcon({
      className: 'custom-agri-marker',
      html: buildMapPinHtml('farmer', district.name, 'low', userCoords ? 'Live GPS' : 'Farm'),
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
    L.marker([farmLat, farmLng], { icon: farmerIcon })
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
          weight: selected?.id === node.id ? 5 : 2.8,
          dashArray: node.routeRisk === 'high' ? '8,6' : undefined,
          opacity: 0.85,
        }
      ).addTo(group);

      const shortLabel =
        !node.verified
          ? '⚠ Unverified'
          : node.type === 'cold_storage'
          ? 'Cold Store'
          : node.type === 'fpo'
          ? 'FPO Hub'
          : node.type === 'mandi'
          ? node.id === 'city-mandi'
            ? 'City Mandi'
            : 'Local Mandi'
          : 'Buyer';
      const subLabel =
        node.type === 'cold_storage'
          ? `₹${node.dailyCostPerCrate}/d`
          : node.pricePerKg
          ? `₹${node.pricePerKg}/kg`
          : undefined;

      const icon = L.divIcon({
        className: 'custom-agri-marker',
        html: buildMapPinHtml(node.type, shortLabel, node.verified ? node.routeRisk : 'high', subLabel),
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([node.lat, node.lng], { icon }).addTo(group);
      marker.on('click', () => setSelected(node));
    });
  }, [district, marketNodes, filter, selected, locationEnabled, userCoords]);

  // Privacy / Permission Gate: Do NOT show buyer/user pins until Location is turned ON!
  if (!locationEnabled) {
    return (
      <div className="bg-white/95 rounded-3xl border-2 border-emerald-200 p-6 shadow-md text-center flex flex-col items-center gap-3.5 mt-2">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center">
          <MapPin className="w-8 h-8" />
        </div>
        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            {lang === 'ta'
              ? 'வாங்குபவர் & வரைபடத்தை பார்க்க இருப்பிடம் தேவை'
              : 'Turn On Location to Unlock Live Map'}
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed">
            {lang === 'ta'
              ? 'உங்கள் பாதுகாப்பிற்காக, அனுமதி கொடுத்த பிறகு தான் உங்கள் பண்ணை, மண்டி மற்றும் சரிபார்க்கப்பட்ட வாங்குபவர் இடங்கள் வரைபடத்தில் காட்டப்படும்.'
              : 'For your privacy & security, buyer locations, mandis, and cold-storage routes only appear after you allow location access.'}
          </p>
        </div>
        <button
          onClick={onRequestLocation}
          className="w-full py-3.5 rounded-2xl bg-[#123526] hover:bg-[#1B533A] text-white text-xs font-extrabold shadow-lg transition active:scale-95"
        >
          {lang === 'ta' ? 'இருப்பிடத்தை அனுமதி' : 'Allow Location Access'}
        </button>
        <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-emerald-800">
          <ShieldCheck className="w-3.5 h-3.5" />
          {lang === 'ta' ? 'AI பாதுகாப்பு: போலி வாங்குபவர்கள் எச்சரிக்கப்படுவார்கள்' : 'AI Security: Fake/unverified buyers auto-flagged'}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 pb-4">
      {/* Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-0.5">
        {[
          { id: 'all', label: lang === 'ta' ? 'அனைத்தும்' : 'All Sites' },
          { id: 'cold_storage', label: lang === 'ta' ? '❄️ குளிர் சேமிப்பு' : '❄️ Cold Store' },
          { id: 'mandi', label: lang === 'ta' ? '🏪 மண்டிகள்' : '🏪 Mandis' },
          { id: 'buyer', label: lang === 'ta' ? '🛒 வாங்குபவர் / FPO' : '🛒 Buyers / FPO' },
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
          <span className="text-emerald-700">
            ━ {lang === 'ta' ? 'பாதுகாப்பு பாதை' : 'Safe Route'}
          </span>
          <span className="text-amber-600">
            ━ {lang === 'ta' ? 'தாமத கவனம்' : 'Watch Delay'}
          </span>
          <span className="text-red-600">
            ┄ {lang === 'ta' ? `அதிக அபாயம் (${transportDelayHours}மணி)` : `High Risk (${transportDelayHours}h)`}
          </span>
        </div>
      </div>

      {/* Selected Location Detail Card */}
      {selected && (
        <div className="bg-white rounded-2xl border-2 border-slate-200 p-4 shadow-sm flex flex-col gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <div className="shrink-0">
                {selected.type === 'cold_storage' ? (
                  <ColdStorageScene className="w-12 h-12" />
                ) : selected.type === 'mandi' ? (
                  <MandiMarketScene className="w-12 h-12" />
                ) : (
                  <BuyerHandshakeScene className="w-12 h-12" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 leading-tight">
                  {selected.name}
                </h3>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">
                  {selected.distanceKm} {lang === 'ta' ? 'கி.மீ' : 'km'} • ~{selected.travelHours}
                  {lang === 'ta' ? 'மணி பயணம்' : 'h travel'}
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
              {tRisk(selected.routeRisk, lang)}
            </span>
          </div>

          <div className="flex items-center justify-between bg-[#F4F9F5] rounded-xl px-3 py-2 text-xs font-bold">
            {selected.type === 'cold_storage' ? (
              <>
                <span className="text-slate-600">
                  {lang === 'ta'
                    ? `கொள்ளளவு: ${selected.capacityTons} டன்`
                    : `Capacity: ${selected.capacityTons} Tons`}
                </span>
                <span className="text-sky-800">
                  ₹{selected.dailyCostPerCrate}/{lang === 'ta' ? 'கிரேட்/நாள்' : 'crate/day'}
                </span>
              </>
            ) : (
              <>
                <span className="text-slate-600">
                  {selected.arrivalLevel === 'high'
                    ? lang === 'ta'
                      ? '⚠ அதிக வரத்து நெரிசல்'
                      : '⚠ High arrival rush'
                    : lang === 'ta'
                    ? 'சாதாரண வரத்து'
                    : 'Normal arrivals'}
                </span>
                <span className="text-emerald-800 text-sm font-black">
                  ₹{selected.pricePerKg}/{lang === 'ta' ? 'கிலோ' : 'kg'}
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
              {lang === 'ta' ? 'வழி காட்டு' : 'Directions'}
            </a>
          </div>
        </div>
      )}

      {/* Quick Tappable List with Small Illustrations */}
      <div className="flex flex-col gap-1.5">
        {marketNodes.map((n) => (
          <button
            key={n.id}
            onClick={() => setSelected(n)}
            className={`w-full text-left bg-white rounded-xl px-2.5 py-2 border flex items-center justify-between text-xs transition ${
              selected?.id === n.id
                ? 'border-emerald-600 bg-emerald-50/40 shadow-sm'
                : 'border-slate-200'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0 pr-2">
              {n.type === 'cold_storage' ? (
                <ColdStorageScene className="w-8 h-8 shrink-0" />
              ) : n.type === 'mandi' ? (
                <MandiMarketScene className="w-8 h-8 shrink-0" />
              ) : (
                <BuyerHandshakeScene className="w-8 h-8 shrink-0" />
              )}
                <span className="font-bold text-slate-900 truncate flex items-center gap-1">
                  {n.name}
                  {!n.verified && (
                    <ShieldAlert className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  )}
                </span>
            </div>
            <span className="font-extrabold text-slate-600 shrink-0">
              {n.distanceKm} {lang === 'ta' ? 'கி.மீ' : 'km'}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
