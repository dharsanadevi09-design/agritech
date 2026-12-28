import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Phone,
  Navigation,
  AlertTriangle,
  MapPin,
  ShieldCheck,
  ShieldAlert,
  Landmark,
  Radar,
  RefreshCw,
  Route,
} from 'lucide-react';
import { CropId, DistrictInfo, Language, LocationPermissionState, MarketNode } from '../types';
import { CROPS } from '../data/agriData';
import {
  fetchNearbyOsmMarkets,
  haversineKm,
  OsmMarketPlace,
  REAL_TN_MANDIS,
  RealMandi,
} from '../data/realMandis';
import { fetchMlPricePrediction, MlBackendResult } from '../api/mlBackendApi';
import {
  buildMapPinHtml,
  ColdStorageScene,
  MandiMarketScene,
  BuyerHandshakeScene,
} from './AgriIllustrations';
import { tRisk } from '../utils/i18nHelpers';

interface MapTabProps {
  district: DistrictInfo;
  activeCropId: CropId;
  marketNodes: MarketNode[];
  transportDelayHours: number;
  lang: Language;
  locationPerm: LocationPermissionState;
  userCoords: { lat: number; lng: number } | null;
  onRequestLocation: () => void;
}

type MapMode = 'routes' | 'real_mandis' | 'osm_live';

export const MapTab: React.FC<MapTabProps> = ({
  district,
  activeCropId,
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

  const [mode, setMode] = useState<MapMode>('real_mandis');
  const [selected, setSelected] = useState<MarketNode>(marketNodes[0]);
  const [filter, setFilter] = useState<'all' | 'mandi' | 'cold_storage' | 'buyer'>('all');
  const [mandiKindFilter, setMandiKindFilter] = useState<
    'all' | 'wholesale' | 'uzhavar_sandhai' | 'commodity_hub'
  >('all');
  const [osmKindFilter, setOsmKindFilter] = useState<
    'all' | 'marketplace' | 'farm_shop' | 'greengrocer'
  >('all');

  const [selectedRealMandi, setSelectedRealMandi] = useState<RealMandi>(REAL_TN_MANDIS[0]);
  const [mandiPrice, setMandiPrice] = useState<MlBackendResult | null>(null);
  const [mandiPriceLoading, setMandiPriceLoading] = useState(false);

  const [osmPlaces, setOsmPlaces] = useState<OsmMarketPlace[]>([]);
  const [selectedOsm, setSelectedOsm] = useState<OsmMarketPlace | null>(null);
  const [osmLoading, setOsmLoading] = useState(false);
  const [osmError, setOsmError] = useState('');

  const farmLat = userCoords?.lat ?? district.lat;
  const farmLng = userCoords?.lng ?? district.lng;
  const activeCrop = CROPS[activeCropId];

  const sortedRealMandis = useMemo(() => {
    return [...REAL_TN_MANDIS]
      .map((m) => ({ ...m, distanceKm: haversineKm(farmLat, farmLng, m.lat, m.lng) }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [farmLat, farmLng]);

  const visibleRealMandis = useMemo(() => {
    if (mandiKindFilter === 'all') return sortedRealMandis;
    return sortedRealMandis.filter((m) => m.kind === mandiKindFilter);
  }, [sortedRealMandis, mandiKindFilter]);

  const visibleOsmPlaces = useMemo(() => {
    if (osmKindFilter === 'all') return osmPlaces;
    return osmPlaces.filter((p) => p.kind === osmKindFilter);
  }, [osmPlaces, osmKindFilter]);

  useEffect(() => {
    setSelected(marketNodes.find((n) => n.type === 'cold_storage') ?? marketNodes[0]);
  }, [district.id]);

  // Default selected real mandi = nearest to user's farm/district
  useEffect(() => {
    if (sortedRealMandis.length > 0) {
      setSelectedRealMandi(sortedRealMandis[0]);
    }
  }, [district.id, userCoords?.lat, userCoords?.lng]);

  // Fetch real Agmarknet / ML rate from backend for the tapped real Tamil Nadu mandi
  useEffect(() => {
    if (mode !== 'real_mandis' || !selectedRealMandi) return;
    let active = true;
    setMandiPriceLoading(true);
    setMandiPrice(null);
    fetchMlPricePrediction(activeCrop.name.en, selectedRealMandi.districtName)
      .then((res) => {
        if (active) setMandiPrice(res);
      })
      .finally(() => {
        if (active) setMandiPriceLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mode, selectedRealMandi?.id, activeCrop.id]);

  const loadOsmMarkets = async (radiusMeters = 20000) => {
    setOsmLoading(true);
    setOsmError('');
    try {
      const places = await fetchNearbyOsmMarkets(farmLat, farmLng, radiusMeters);
      setOsmPlaces(places);
      setSelectedOsm(places[0] ?? null);
      if (places.length === 0) {
        setOsmError(
          lang === 'ta'
            ? `${Math.round(radiusMeters / 1000)} கி.மீ சுற்றளவில் OpenStreetMap சந்தைகள் கிடைக்கவில்லை. "21 மண்டிகள்" தாவலை பார்க்கவும்.`
            : `No mapped OpenStreetMap markets found within ${Math.round(radiusMeters / 1000)} km. Try widening scan or viewing Real Mandis.`
        );
      }
    } catch {
      setOsmError(
        lang === 'ta'
          ? 'நேரடி OpenStreetMap தேடல் தற்காலிகமாக கிடைக்கவில்லை. மீண்டும் முயற்சிக்கவும்.'
          : 'Live OpenStreetMap lookup is temporarily busy. Please try again in a few seconds.'
      );
    } finally {
      setOsmLoading(false);
    }
  };

  useEffect(() => {
    if (locationEnabled && mode === 'osm_live' && osmPlaces.length === 0 && !osmLoading) {
      void loadOsmMarkets();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationEnabled, mode]);

  // Initialize Leaflet map once location permission is enabled
  useEffect(() => {
    if (!locationEnabled || !mapRef.current || leafletRef.current) return;
    const map = L.map(mapRef.current, {
      center: [farmLat, farmLng],
      zoom: 8,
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

  // Render markers & routes according to active mode
  useEffect(() => {
    const map = leafletRef.current;
    const group = layerGroupRef.current;
    if (!locationEnabled || !map || !group) return;

    group.clearLayers();

    // Always place Farmer Home marker
    const farmerIcon = L.divIcon({
      className: 'custom-agri-marker',
      html: buildMapPinHtml('farmer', district.name, 'low', userCoords ? 'Live GPS' : 'Farm'),
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
    L.marker([farmLat, farmLng], { icon: farmerIcon })
      .bindPopup(`<strong>${lang === 'ta' ? 'உங்கள் பண்ணை' : 'Your Farm'} (${district.name})</strong>`)
      .addTo(group);

    if (mode === 'real_mandis') {
      const bounds = L.latLngBounds([[farmLat, farmLng]]);
      visibleRealMandis.forEach((m) => {
        bounds.extend([m.lat, m.lng]);
        const shortName = m.name.split(' ')[0];
        const isSel = selectedRealMandi?.id === m.id;
        const pinKind =
          m.kind === 'uzhavar_sandhai'
            ? 'uzhavar_sandhai'
            : m.kind === 'commodity_hub'
            ? 'commodity_hub'
            : 'real_mandi';
        const lineColor =
          m.kind === 'uzhavar_sandhai'
            ? '#059669'
            : m.kind === 'commodity_hub'
            ? '#7C3AED'
            : '#B45309';
        const tag =
          m.kind === 'uzhavar_sandhai'
            ? '🧺 Sandhai'
            : m.kind === 'commodity_hub'
            ? '⭐ Hub'
            : '🏛️ Mandi';

        if (isSel) {
          L.polyline(
            [
              [farmLat, farmLng],
              [m.lat, m.lng],
            ],
            { color: lineColor, weight: 3.5, dashArray: '6,5', opacity: 0.9 }
          ).addTo(group);
        }

        const icon = L.divIcon({
          className: 'custom-agri-marker',
          html: buildMapPinHtml(
            pinKind,
            lang === 'ta' ? m.nameTa.split(' ')[0] : shortName,
            isSel ? 'low' : 'medium',
            `${m.distanceKm}km · ${tag}`
          ),
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });
        const marker = L.marker([m.lat, m.lng], { icon }).addTo(group);
        marker.on('click', () => setSelectedRealMandi(m));
      });
      if (visibleRealMandis.length > 0) {
        map.fitBounds(bounds.pad(0.14), { maxZoom: 11 });
      }
      return;
    }

    if (mode === 'osm_live') {
      const bounds = L.latLngBounds([[farmLat, farmLng]]);
      visibleOsmPlaces.forEach((p) => {
        bounds.extend([p.lat, p.lng]);
        const isSel = selectedOsm?.id === p.id;
        const pinKind =
          p.kind === 'marketplace'
            ? 'osm_marketplace'
            : p.kind === 'farm_shop'
            ? 'osm_farm'
            : 'osm_grocer';
        const lineColor =
          p.kind === 'marketplace'
            ? '#4F46E5'
            : p.kind === 'farm_shop'
            ? '#0D9488'
            : '#DB2777';
        const tag =
          p.kind === 'marketplace'
            ? '🏪 Market'
            : p.kind === 'farm_shop'
            ? '🌱 Farm'
            : '🛍️ Shop';
        if (isSel) {
          L.polyline(
            [
              [farmLat, farmLng],
              [p.lat, p.lng],
            ],
            { color: lineColor, weight: 3.2, dashArray: '5,5', opacity: 0.85 }
          ).addTo(group);
        }
        const icon = L.divIcon({
          className: 'custom-agri-marker',
          html: buildMapPinHtml(
            pinKind,
            p.name.length > 14 ? `${p.name.slice(0, 13)}…` : p.name,
            'low',
            `${p.distanceKm}km · ${tag}`
          ),
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });
        const marker = L.marker([p.lat, p.lng], { icon }).addTo(group);
        marker.on('click', () => setSelectedOsm(p));
      });
      if (visibleOsmPlaces.length > 0) {
        map.fitBounds(bounds.pad(0.18), { maxZoom: 14 });
      } else {
        map.setView([farmLat, farmLng], 12);
      }
      return;
    }

    // mode === 'routes' (existing route-risk planner + real local mandi coordinates)
    map.setView([farmLat, farmLng], 10);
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

      L.polyline(
        [
          [farmLat, farmLng],
          [node.lat, node.lng],
        ],
        {
          color: routeColor,
          weight: selected?.id === node.id ? 5 : 2.8,
          dashArray: node.routeRisk === 'high' ? '8,6' : undefined,
          opacity: 0.85,
        }
      ).addTo(group);

      const shortLabel = !node.verified
        ? '⚠ Unverified'
        : node.type === 'cold_storage'
        ? 'Cold Store'
        : node.type === 'fpo'
        ? 'FPO Hub'
        : node.type === 'mandi'
        ? node.id === 'city-mandi'
          ? 'City Mandi'
          : 'Real Mandi'
        : 'Buyer';
      const subLabel =
        node.type === 'cold_storage'
          ? `₹${node.dailyCostPerCrate}/d`
          : node.pricePerKg
          ? `₹${node.pricePerKg}/kg`
          : undefined;

      const icon = L.divIcon({
        className: 'custom-agri-marker',
        html: buildMapPinHtml(
          node.type,
          shortLabel,
          node.verified ? node.routeRisk : 'high',
          subLabel
        ),
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([node.lat, node.lng], { icon }).addTo(group);
      marker.on('click', () => setSelected(node));
    });
  }, [
    mode,
    district,
    marketNodes,
    filter,
    selected,
    visibleRealMandis,
    selectedRealMandi,
    visibleOsmPlaces,
    selectedOsm,
    locationEnabled,
    userCoords,
    farmLat,
    farmLng,
    lang,
  ]);

  // Privacy / Permission Gate
  if (!locationEnabled) {
    return (
      <div className="bg-white/95 rounded-3xl border-2 border-emerald-200 p-6 shadow-md text-center flex flex-col items-center gap-3.5 mt-2">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center">
          <MapPin className="w-8 h-8" />
        </div>
        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            {lang === 'ta'
              ? 'உண்மையான மண்டிகள் & வரைபடத்தை பார்க்க இருப்பிடம் தேவை'
              : 'Turn On Location to Unlock Real Mandi Map'}
          </h3>
          <p className="text-xs text-slate-500 font-medium mt-1 leading-relaxed">
            {lang === 'ta'
              ? 'அனுமதி கொடுத்த பிறகு 21 உண்மையான தமிழக மண்டிகள், அருகிலுள்ள OpenStreetMap சந்தைகள் மற்றும் வழிகள் காட்டப்படும்.'
              : 'Once allowed, see 21 real Tamil Nadu wholesale mandis, live nearby OpenStreetMap markets, and cold-storage routes.'}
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
          {lang === 'ta'
            ? 'AI பாதுகாப்பு: போலி வாங்குபவர்கள் எச்சரிக்கப்படுவார்கள்'
            : 'AI Security: Fake/unverified buyers auto-flagged'}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 pb-4">
      {/* Top 3-Mode Switcher */}
      <div className="grid grid-cols-3 gap-1.5 bg-white/90 p-1 rounded-2xl border border-slate-200 shadow-sm">
        <button
          onClick={() => setMode('real_mandis')}
          className={`flex items-center justify-center gap-1 py-2 rounded-xl text-[10.5px] font-extrabold transition ${
            mode === 'real_mandis'
              ? 'bg-amber-600 text-white shadow'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Landmark className="w-3.5 h-3.5 shrink-0" />
          <span>{lang === 'ta' ? '21 மண்டிகள்' : 'Real Mandis'}</span>
        </button>
        <button
          onClick={() => setMode('osm_live')}
          className={`flex items-center justify-center gap-1 py-2 rounded-xl text-[10.5px] font-extrabold transition ${
            mode === 'osm_live'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Radar className="w-3.5 h-3.5 shrink-0" />
          <span>{lang === 'ta' ? 'அருகில் (OSM)' : 'Nearby Live'}</span>
        </button>
        <button
          onClick={() => setMode('routes')}
          className={`flex items-center justify-center gap-1 py-2 rounded-xl text-[10.5px] font-extrabold transition ${
            mode === 'routes'
              ? 'bg-[#123526] text-white shadow'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Route className="w-3.5 h-3.5 shrink-0" />
          <span>{lang === 'ta' ? 'வழி & சேமிப்பு' : 'Routes'}</span>
        </button>
      </div>

      {/* Sub-controls per mode */}
      {mode === 'real_mandis' && (
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {[
            { id: 'all', label: lang === 'ta' ? 'அனைத்தும் (21)' : 'All (21)', active: 'bg-slate-900 text-white border-slate-900' },
            { id: 'wholesale', label: lang === 'ta' ? '🏛️ மொத்த மண்டி' : '🏛️ Wholesale Mandi', active: 'bg-amber-700 text-white border-amber-700' },
            { id: 'uzhavar_sandhai', label: lang === 'ta' ? '🧺 உழவர் சந்தை' : '🧺 Uzhavar Sandhai', active: 'bg-emerald-600 text-white border-emerald-600' },
            { id: 'commodity_hub', label: lang === 'ta' ? '⭐ சிறப்பு மையம்' : '⭐ Commodity Hub', active: 'bg-violet-600 text-white border-violet-600' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setMandiKindFilter(f.id as typeof mandiKindFilter)}
              className={`shrink-0 px-2.5 py-1.5 rounded-full text-[10.5px] font-extrabold border transition ${
                mandiKindFilter === f.id ? f.active : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {mode === 'routes' && (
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
      )}

      {mode === 'osm_live' && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-2 text-[11px] font-bold text-indigo-900">
            <span>
              {lang === 'ta'
                ? `20 கி.மீ சுற்றளவு: ${osmPlaces.length} உண்மையான இடங்கள்`
                : `OSM Live (20 km): ${osmPlaces.length} real places`}
            </span>
            <button
              onClick={() => void loadOsmMarkets(20000)}
              disabled={osmLoading}
              className="inline-flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1 rounded-lg text-[10px] font-extrabold shrink-0"
            >
              <RefreshCw className={`w-3 h-3 ${osmLoading ? 'animate-spin' : ''}`} />
              {lang === 'ta' ? 'தேடு' : 'Scan'}
            </button>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {[
              { id: 'all', label: lang === 'ta' ? 'அனைத்தும்' : 'All', active: 'bg-slate-900 text-white border-slate-900' },
              { id: 'marketplace', label: lang === 'ta' ? '🏪 பொது சந்தை' : '🏪 Marketplace', active: 'bg-indigo-600 text-white border-indigo-600' },
              { id: 'farm_shop', label: lang === 'ta' ? '🌱 பண்ணை கடை' : '🌱 Farm Shop', active: 'bg-teal-600 text-white border-teal-600' },
              { id: 'greengrocer', label: lang === 'ta' ? '🛍️ காய்கறி கடை' : '🛍️ Veg Shop', active: 'bg-pink-600 text-white border-pink-600' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setOsmKindFilter(f.id as typeof osmKindFilter)}
                className={`shrink-0 px-2.5 py-1.5 rounded-full text-[10.5px] font-extrabold border transition ${
                  osmKindFilter === f.id ? f.active : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Live Map Box */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-emerald-900/15 shadow-md bg-slate-200">
        <div ref={mapRef} className="h-[320px] w-full" />
        <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-white/95 backdrop-blur rounded-xl px-2.5 py-1.5 flex items-center justify-between text-[10px] font-extrabold shadow">
          {mode === 'real_mandis' ? (
            <>
              <span className="text-amber-800">
                🏛️ {lang === 'ta' ? 'மண்டி' : 'Mandi'}
              </span>
              <span className="text-emerald-700">
                🧺 {lang === 'ta' ? 'உழவர் சந்தை' : 'Sandhai'}
              </span>
              <span className="text-violet-700">
                ⭐ {lang === 'ta' ? 'சிறப்பு மையம்' : 'Hub'}
              </span>
            </>
          ) : mode === 'osm_live' ? (
            <>
              <span className="text-indigo-700">
                🏪 {lang === 'ta' ? 'சந்தை' : 'Market'}
              </span>
              <span className="text-teal-700">
                🌱 {lang === 'ta' ? 'பண்ணை' : 'Farm'}
              </span>
              <span className="text-pink-700">
                🛍️ {lang === 'ta' ? 'காய்கறி கடை' : 'Veg Shop'}
              </span>
            </>
          ) : (
            <>
              <span className="text-emerald-700">
                ━ {lang === 'ta' ? 'பாதுகாப்பு' : 'Safe'}
              </span>
              <span className="text-amber-600">
                ━ {lang === 'ta' ? 'கவனம்' : 'Watch'}
              </span>
              <span className="text-red-600">
                ┄ {lang === 'ta' ? `அபாயம் (${transportDelayHours}ம)` : `High Risk (${transportDelayHours}h)`}
              </span>
            </>
          )}
        </div>
      </div>

      {/* ===== MODE 1: REAL TN MANDIS DETAIL + LIST ===== */}
      {mode === 'real_mandis' && (
        <>
          {selectedRealMandi && (
            <div className="bg-white rounded-2xl border-2 border-amber-300 p-4 shadow-sm flex flex-col gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <MandiMarketScene className="w-12 h-12 shrink-0" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-slate-900 leading-tight">
                      {lang === 'ta' ? selectedRealMandi.nameTa : selectedRealMandi.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 font-semibold mt-0.5">
                      {selectedRealMandi.districtName} •{' '}
                      {haversineKm(farmLat, farmLng, selectedRealMandi.lat, selectedRealMandi.lng)}{' '}
                      {lang === 'ta' ? 'கி.மீ தொலைவு' : 'km from farm'}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[9.5px] font-extrabold px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 ${
                    selectedRealMandi.kind === 'uzhavar_sandhai'
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                      : selectedRealMandi.kind === 'commodity_hub'
                      ? 'bg-violet-100 text-violet-900 border-violet-300'
                      : 'bg-amber-100 text-amber-900 border-amber-300'
                  }`}
                >
                  {selectedRealMandi.kind === 'uzhavar_sandhai'
                    ? lang === 'ta'
                      ? '🧺 உழவர் சந்தை'
                      : '🧺 Uzhavar Sandhai'
                    : selectedRealMandi.kind === 'commodity_hub'
                    ? lang === 'ta'
                      ? '⭐ சிறப்பு மையம்'
                      : '⭐ Commodity Hub'
                    : lang === 'ta'
                    ? '🏛️ மொத்த மண்டி'
                    : '🏛️ Wholesale Mandi'}
                </span>
              </div>

              <div className="text-[11px] font-semibold text-slate-600 bg-amber-50/70 rounded-xl px-3 py-1.5">
                {activeCrop.emoji} {selectedRealMandi.specialty[lang]}
              </div>

              {/* Live Backend Price Lookup for selected mandi's district & active crop */}
              <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-xs">
                <div className="font-bold text-emerald-900">
                  {activeCrop.emoji} {lang === 'ta' ? activeCrop.name.ta : activeCrop.name.en} (
                  {selectedRealMandi.districtName})
                </div>
                <div className="text-right">
                  {mandiPriceLoading ? (
                    <span className="text-[10.5px] font-bold text-slate-500">
                      {lang === 'ta' ? 'தேடுகிறது...' : 'Loading...'}
                    </span>
                  ) : mandiPrice?.connected && mandiPrice.lastRecordedPriceKg ? (
                    <div className="leading-tight">
                      <div className="text-sm font-black text-emerald-800">
                        ₹{mandiPrice.lastRecordedPriceKg}/kg
                      </div>
                      <div className="text-[9px] font-bold text-emerald-700">
                        {mandiPrice.prediction?.data_source === 'agmarknet_snapshot_2025'
                          ? 'Agmarknet 2025'
                          : mandiPrice.prediction?.data_source === 'state_snapshot_2025'
                          ? 'TN Median 2025'
                          : 'ML Backend'}
                      </div>
                    </div>
                  ) : (
                    <span className="text-[10.5px] font-bold text-slate-500">
                      {lang === 'ta' ? 'தரவு இல்லை' : 'No snapshot'}
                    </span>
                  )}
                </div>
              </div>

              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${selectedRealMandi.lat},${selectedRealMandi.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold"
              >
                <Navigation className="w-3.5 h-3.5" />
                {lang === 'ta'
                  ? 'Google Maps வழி காட்டு'
                  : 'Open Directions in Google Maps'}
              </a>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            {visibleRealMandis.slice(0, 14).map((m) => (
              <button
                key={m.id}
                onClick={() => setSelectedRealMandi(m)}
                className={`w-full text-left bg-white rounded-xl px-3 py-2 border flex items-center justify-between text-xs transition ${
                  selectedRealMandi?.id === m.id
                    ? m.kind === 'uzhavar_sandhai'
                      ? 'border-emerald-600 bg-emerald-50/50 shadow-sm'
                      : m.kind === 'commodity_hub'
                      ? 'border-violet-600 bg-violet-50/50 shadow-sm'
                      : 'border-amber-600 bg-amber-50/50 shadow-sm'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 pr-2">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm shrink-0 ${
                      m.kind === 'uzhavar_sandhai'
                        ? 'bg-emerald-100'
                        : m.kind === 'commodity_hub'
                        ? 'bg-violet-100'
                        : 'bg-amber-100'
                    }`}
                  >
                    {m.kind === 'uzhavar_sandhai' ? '🧺' : m.kind === 'commodity_hub' ? '⭐' : '🏛️'}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">
                      {lang === 'ta' ? m.nameTa : m.name}
                    </div>
                    <div className="text-[10px] font-semibold text-slate-500 truncate">
                      {m.districtName} • {m.specialty[lang]}
                    </div>
                  </div>
                </div>
                <span className="font-extrabold text-slate-700 shrink-0">
                  {m.distanceKm} {lang === 'ta' ? 'கி.மீ' : 'km'}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* ===== MODE 2: LIVE OPENSTREETMAP NEARBY MARKETS ===== */}
      {mode === 'osm_live' && (
        <div className="flex flex-col gap-2">
          {osmError && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3 py-2 text-xs font-semibold">
              {osmError}
            </div>
          )}
          {selectedOsm && (
            <div className="bg-white rounded-2xl border-2 border-indigo-300 p-4 shadow-sm flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">{selectedOsm.name}</h3>
                  <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                    {selectedOsm.distanceKm} {lang === 'ta' ? 'கி.மீ' : 'km'} •{' '}
                    {selectedOsm.kind === 'marketplace'
                      ? lang === 'ta'
                        ? 'பொதுச் சந்தை'
                        : 'Marketplace'
                      : selectedOsm.kind === 'farm_shop'
                      ? lang === 'ta'
                        ? 'பண்ணை அங்காடி'
                        : 'Farm Shop'
                      : lang === 'ta'
                      ? 'காய்கறி கடை'
                      : 'Greengrocer'}
                  </p>
                  {selectedOsm.address && (
                    <p className="text-[10.5px] text-slate-500 mt-0.5">{selectedOsm.address}</p>
                  )}
                </div>
              </div>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${selectedOsm.lat},${selectedOsm.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold"
              >
                <Navigation className="w-3.5 h-3.5" />
                {lang === 'ta' ? 'Google Maps வழி காட்டு' : 'Directions in Google Maps'}
              </a>
            </div>
          )}
          {visibleOsmPlaces.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedOsm(p)}
              className={`w-full text-left bg-white rounded-xl px-3 py-2 border flex items-center justify-between text-xs transition ${
                selectedOsm?.id === p.id
                  ? p.kind === 'marketplace'
                    ? 'border-indigo-600 bg-indigo-50/40 shadow-sm'
                    : p.kind === 'farm_shop'
                    ? 'border-teal-600 bg-teal-50/40 shadow-sm'
                    : 'border-pink-600 bg-pink-50/40 shadow-sm'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0 pr-2">
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm shrink-0 ${
                    p.kind === 'marketplace'
                      ? 'bg-indigo-100'
                      : p.kind === 'farm_shop'
                      ? 'bg-teal-100'
                      : 'bg-pink-100'
                  }`}
                >
                  {p.kind === 'marketplace' ? '🏪' : p.kind === 'farm_shop' ? '🌱' : '🛍️'}
                </span>
                <span className="font-bold text-slate-900 truncate">{p.name}</span>
              </div>
              <span className="font-extrabold text-slate-700 shrink-0">
                {p.distanceKm} {lang === 'ta' ? 'கி.மீ' : 'km'}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* ===== MODE 3: ROUTES, COLD STORAGE & BUYERS ===== */}
      {mode === 'routes' && (
        <>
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
        </>
      )}
    </div>
  );
};
