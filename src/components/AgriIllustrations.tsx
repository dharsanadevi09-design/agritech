import React from 'react';
import { RiskLevel } from '../types';

interface IconProps {
  className?: string;
}

/** Fresh crop harvest basket with warm morning sun */
export const HarvestScene: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 72 72" fill="none" className={className}>
    <rect width="72" height="72" rx="18" fill="#ECFDF5" />
    <circle cx="52" cy="18" r="9" fill="#FBBF24" />
    <path d="M52 5V8M63 18H60M59 11L57 13M45 11L47 13" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M12 52C20 46 52 46 60 52V60H12V52Z" fill="#86EFAC" />
    {/* Basket */}
    <path d="M19 37H53L48 54H24L19 37Z" fill="#D97706" />
    <path d="M16 34H56V39H16V34Z" fill="#B45309" rx="2" />
    {/* Fresh produce inside */}
    <circle cx="29" cy="30" r="6.5" fill="#DC2626" />
    <circle cx="43" cy="30" r="6.5" fill="#EF4444" />
    <circle cx="36" cy="26" r="7" fill="#DC2626" />
    <path d="M36 18C38 15 41 15 42 17C40 19 37 20 36 18Z" fill="#16A34A" />
    <path d="M36 18C34 15 31 15 30 17C32 19 35 20 36 18Z" fill="#15803D" />
    {/* Highlights */}
    <circle cx="33" cy="24" r="1.8" fill="#FCA5A5" />
    <line x1="27" y1="42" x2="29" y2="51" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />
    <line x1="36" y1="42" x2="36" y2="51" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />
    <line x1="45" y1="42" x2="43" y2="51" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Stacked wooden/plastic crates with quality check */
export const PackingScene: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 72 72" fill="none" className={className}>
    <rect width="72" height="72" rx="18" fill="#F0FDF4" />
    <rect x="13" y="34" width="32" height="22" rx="4" fill="#D97706" />
    <rect x="13" y="42" width="32" height="3" fill="#B45309" />
    <rect x="27" y="18" width="28" height="19" rx="4" fill="#F59E0B" />
    <rect x="27" y="25" width="28" height="3" fill="#B45309" />
    <circle cx="34" cy="18" r="4" fill="#DC2626" />
    <circle cx="42" cy="17" r="4.2" fill="#EF4444" />
    <circle cx="49" cy="18" r="3.8" fill="#DC2626" />
    {/* Quality check badge */}
    <circle cx="52" cy="49" r="11" fill="#059669" stroke="#FFFFFF" strokeWidth="2.5" />
    <path d="M47 49L50.5 52.5L57 45.5" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Transport truck with heat/delay indicator */
export const TransitTruckScene: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 72 72" fill="none" className={className}>
    <rect width="72" height="72" rx="18" fill="#FEF2F2" />
    {/* Road */}
    <rect x="8" y="51" width="56" height="4" rx="2" fill="#CBD5E1" />
    {/* Truck cargo */}
    <rect x="12" y="26" width="32" height="20" rx="4" fill="#DC2626" />
    <rect x="15" y="29" width="26" height="8" rx="2" fill="#FCA5A5" opacity="0.45" />
    {/* Cabin */}
    <path d="M44 32H55L60 40V46H44V32Z" fill="#1E293B" />
    <path d="M47 35H53.5L56.5 40H47V35Z" fill="#BAE6FD" />
    {/* Wheels */}
    <circle cx="22" cy="48" r="6" fill="#0F172A" />
    <circle cx="22" cy="48" r="2.5" fill="#E2E8F0" />
    <circle cx="52" cy="48" r="6" fill="#0F172A" />
    <circle cx="52" cy="48" r="2.5" fill="#E2E8F0" />
    {/* Clock warning */}
    <circle cx="20" cy="18" r="8" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2" />
    <path d="M20 14V18L23 20" stroke="#1C1917" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Cold storage facility with snowflake */
export const ColdStorageScene: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 72 72" fill="none" className={className}>
    <rect width="72" height="72" rx="18" fill="#E0F2FE" />
    {/* Cold room building */}
    <path d="M12 31L36 16L60 31V56H12V31Z" fill="#0284C7" />
    <rect x="16" y="33" width="40" height="23" fill="#F0F9FF" rx="2" />
    <rect x="27" y="40" width="18" height="16" rx="2" fill="#0369A1" />
    <circle cx="41" cy="48" r="1.5" fill="#BAE6FD" />
    {/* Snowflake badge */}
    <circle cx="54" cy="18" r="10" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
    <path
      d="M54 12V24M48 18H60M49.8 13.8L58.2 22.2M58.2 13.8L49.8 22.2"
      stroke="#0284C7"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Fresh tick */}
    <rect x="19" y="36" width="5" height="5" rx="1" fill="#38BDF8" />
    <rect x="48" y="36" width="5" height="5" rx="1" fill="#38BDF8" />
  </svg>
);

/** Hot ambient storage warning (sun + sweating crates) */
export const AmbientHeatScene: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 72 72" fill="none" className={className}>
    <rect width="72" height="72" rx="18" fill="#FFFBEB" />
    {/* Strong Sun */}
    <circle cx="36" cy="20" r="11" fill="#F59E0B" />
    <path
      d="M36 5V7M36 33V35M21 20H23M49 20H51M25 9L26.5 10.5M45.5 29.5L47 31M47 9L45.5 10.5M26.5 29.5L25 31"
      stroke="#DC2626"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    {/* Heat waves */}
    <path d="M22 38C25 35 25 32 22 29" stroke="#EA580C" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
    <path d="M50 38C53 35 53 32 50 29" stroke="#EA580C" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
    {/* Open crate in heat */}
    <rect x="18" y="42" width="36" height="17" rx="4" fill="#B45309" />
    <circle cx="28" cy="42" r="4.5" fill="#991B1B" />
    <circle cx="37" cy="41" r="4.5" fill="#DC2626" />
    <circle cx="46" cy="42" r="4.5" fill="#7F1D1D" />
    {/* Alert badge */}
    <circle cx="55" cy="51" r="9" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
    <path d="M55 46V52M55 55V55.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

/** Colorful mandi market stall */
export const MandiMarketScene: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 72 72" fill="none" className={className}>
    <rect width="72" height="72" rx="18" fill="#F0FDFA" />
    {/* Awning */}
    <path d="M12 29L18 17H54L60 29H12Z" fill="#0F766E" />
    <path d="M12 29C12 33 20 33 20 29C20 33 28 33 28 29C28 33 36 33 36 29C36 33 44 33 44 29C44 33 52 33 52 29C52 33 60 33 60 29" fill="#F59E0B" />
    {/* Pillars & counter */}
    <rect x="16" y="31" width="4" height="24" fill="#92400E" />
    <rect x="52" y="31" width="4" height="24" fill="#92400E" />
    <rect x="13" y="42" width="46" height="14" rx="3" fill="#D97706" />
    {/* Produce on table */}
    <circle cx="26" cy="39" r="4.2" fill="#DC2626" />
    <circle cx="35" cy="39" r="4.2" fill="#16A34A" />
    <circle cx="44" cy="39" r="4.2" fill="#FACC15" />
    {/* Rupee badge */}
    <circle cx="53" cy="18" r="9" fill="#059669" stroke="#FFFFFF" strokeWidth="2" />
    <text x="53" y="22" fontSize="11" fill="#FFFFFF" fontWeight="800" textAnchor="middle">₹</text>
  </svg>
);

/** Buyer handshake direct sale */
export const BuyerHandshakeScene: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 72 72" fill="none" className={className}>
    <rect width="72" height="72" rx="18" fill="#FEF3C7" />
    <circle cx="26" cy="28" r="9" fill="#15803D" />
    <circle cx="46" cy="28" r="9" fill="#0F766E" />
    <path d="M12 52C12 43 18 39 26 39C31 39 35 41 36 44C37 41 41 39 46 39C54 39 60 43 60 52" fill="#123526" opacity="0.88" />
    <circle cx="36" cy="48" r="10" fill="#FBBF24" stroke="#FFFFFF" strokeWidth="2.5" />
    <text x="36" y="52.5" fontSize="12" fill="#1C1917" fontWeight="900" textAnchor="middle">₹</text>
  </svg>
);

/** Profit shield with rising trend */
export const ProfitShieldScene: React.FC<IconProps> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 72 72" fill="none" className={className}>
    <rect width="72" height="72" rx="18" fill="#ECFDF5" />
    <path
      d="M36 10L56 18V35C56 48 47 57 36 62C25 57 16 48 16 35V18L36 10Z"
      fill="#059669"
    />
    <path
      d="M36 15L51 21V34.5C51 44.5 44 52 36 56.5C28 52 21 44.5 21 34.5V21L36 15Z"
      fill="#10B981"
    />
    <path
      d="M26 40L33 33L38 38L47 27M41 27H47V33"
      stroke="#FFFFFF"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Friendly Voice Farmer hero badge for Onboarding */
export const VoiceHeroIllustration: React.FC<IconProps> = ({ className = 'w-full h-24' }) => (
  <svg viewBox="0 0 320 96" fill="none" className={className}>
    <rect width="320" height="96" rx="20" fill="#ECFDF5" />
    {/* Soft hills */}
    <path d="M0 72C60 52 130 85 200 66C260 50 295 62 320 56V96H0V72Z" fill="#BBF7D0" />
    <path d="M0 80C90 66 190 92 320 74V96H0V80Z" fill="#86EFAC" />
    {/* Left: crop sprout */}
    <g transform="translate(22, 24)">
      <circle cx="24" cy="24" r="22" fill="#FFFFFF" stroke="#A7F3D0" strokeWidth="2" />
      <path d="M24 38V24" stroke="#15803D" strokeWidth="3" strokeLinecap="round" />
      <path d="M24 27C16 26 12 20 12 14C19 14 24 19 24 27Z" fill="#16A34A" />
      <path d="M24 24C32 23 36 17 36 11C29 11 24 16 24 24Z" fill="#22C55E" />
    </g>
    {/* Arrow 1 */}
    <path d="M84 48H116M110 42L116 48L110 54" stroke="#059669" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    {/* Center: sound wave + mic */}
    <g transform="translate(128, 16)">
      <circle cx="32" cy="32" r="29" fill="#123526" />
      <circle cx="32" cy="32" r="23" fill="#1B5E3F" />
      <rect x="27" y="19" width="10" height="17" rx="5" fill="#86EFAC" />
      <path d="M22 33C22 38.5 26.5 43 32 43C37.5 43 42 38.5 42 33M32 43V47" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
    </g>
    {/* Arrow 2 */}
    <path d="M204 48H236M230 42L236 48L230 54" stroke="#059669" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    {/* Right: profit shield */}
    <g transform="translate(248, 24)">
      <circle cx="24" cy="24" r="22" fill="#FFFFFF" stroke="#FDE68A" strokeWidth="2" />
      <path d="M24 9L36 14V25C36 33 30 39 24 41C18 39 12 33 12 25V14L24 9Z" fill="#F59E0B" />
      <text x="24" y="30" fontSize="14" fontWeight="900" fill="#1C1917" textAnchor="middle">₹</text>
    </g>
  </svg>
);

/** Compact friendly illustrated HTML pin for Leaflet map markers */
export function buildMapPinHtml(
  kind:
    | 'farmer'
    | 'mandi'
    | 'cold_storage'
    | 'buyer'
    | 'fpo'
    | 'real_mandi'
    | 'uzhavar_sandhai'
    | 'commodity_hub'
    | 'osm_marketplace'
    | 'osm_farm'
    | 'osm_grocer',
  label: string,
  risk: RiskLevel,
  subLabel?: string
): string {
  const palette: Record<typeof kind, { bg: string; border: string; svg: string }> = {
    farmer: {
      bg: '#123526',
      border: '#FDE68A',
      svg: `<svg width="24" height="24" viewBox="0 0 32 32" fill="none"><path d="M16 26V14" stroke="#86EFAC" stroke-width="2.5" stroke-linecap="round"/><path d="M16 17C10 16 7 11 7 6C13 6 16 10 16 17Z" fill="#4ADE80"/><path d="M16 14C22 13 25 9 25 4C19 4 16 8 16 14Z" fill="#22C55E"/><circle cx="16" cy="26" r="2.2" fill="#FDE68A"/></svg>`,
    },
    cold_storage: {
      bg: '#0284C7',
      border: '#E0F2FE',
      svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M12 2V22M2 12H22M4.9 4.9L19.1 19.1M19.1 4.9L4.9 19.1" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    },
    mandi: {
      bg: '#D97706',
      border: '#FEF3C7',
      svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M3 9L5 4H19L21 9H3Z" fill="#FFFFFF"/><path d="M4 11V20H20V11" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/><rect x="9" y="14" width="6" height="6" fill="#FEF3C7"/></svg>`,
    },
    buyer: {
      bg: '#059669',
      border: '#D1FAE5',
      svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M4 6H6L8 16H18L20 9H7" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9.5" cy="19.5" r="1.6" fill="#FFFFFF"/><circle cx="16.5" cy="19.5" r="1.6" fill="#FFFFFF"/></svg>`,
    },
    fpo: {
      bg: '#0F766E',
      border: '#CCFBF1',
      svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><circle cx="9" cy="9" r="3" fill="#FFFFFF"/><circle cx="16" cy="10" r="2.5" fill="#CCFBF1"/><path d="M3.5 19C3.5 15.8 6 14 9 14C12 14 14.5 15.8 14.5 19" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/><path d="M14.5 18.5C14.8 16.2 16.2 15 18 15C19.8 15 21 16.2 21 18.5" stroke="#CCFBF1" stroke-width="2" stroke-linecap="round"/></svg>`,
    },
    real_mandi: {
      bg: '#B45309',
      border: '#FEF08A',
      svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M2 10L5 4H19L22 10H2Z" fill="#FEF08A"/><path d="M4 10V20H20V10" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round"/><path d="M9.5 20V14H14.5V20" fill="#FFFFFF"/></svg>`,
    },
    uzhavar_sandhai: {
      bg: '#059669',
      border: '#BBF7D0',
      svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M4 10H20L18.5 19H5.5L4 10Z" fill="#FFFFFF" fill-opacity="0.22" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/><path d="M8 10L10.5 5M16 10L13.5 5" stroke="#BBF7D0" stroke-width="2.2" stroke-linecap="round"/><path d="M9 14H15" stroke="#FEF08A" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    },
    commodity_hub: {
      bg: '#7C3AED',
      border: '#E9D5FF',
      svg: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M12 3L14.8 8.7L21 9.6L16.5 14L17.6 20.2L12 17.2L6.4 20.2L7.5 14L3 9.6L9.2 8.7L12 3Z" fill="#FEF08A" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
    },
    osm_marketplace: {
      bg: '#4F46E5',
      border: '#E0E7FF',
      svg: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none"><path d="M3 9L5 4H19L21 9C21 10.6 19.8 11.8 18.2 11.8C16.9 11.8 15.8 11 15.5 9.8C15.1 11 14 11.8 12.8 11.8C11.5 11.8 10.4 11 10.1 9.8C9.7 11 8.7 11.8 7.4 11.8C5.8 11.8 3 10.6 3 9Z" fill="#FFFFFF"/><path d="M5 12V20H19V12" stroke="#E0E7FF" stroke-width="2" stroke-linecap="round"/></svg>`,
    },
    osm_farm: {
      bg: '#0D9488',
      border: '#CCFBF1',
      svg: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none"><path d="M12 20V11" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/><path d="M12 13C8 12.5 5.5 9.5 5.5 5.5C9.5 5.5 12 8.5 12 13Z" fill="#A7F3D0"/><path d="M12 11C16 10.5 18.5 7.5 18.5 3.5C14.5 3.5 12 6.5 12 11Z" fill="#FFFFFF"/></svg>`,
    },
    osm_grocer: {
      bg: '#DB2777',
      border: '#FBCFE8',
      svg: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none"><path d="M6 8H18L19 20H5L6 8Z" fill="#FFFFFF" fill-opacity="0.22" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/><path d="M9 8V6.5A3 3 0 0 1 15 6.5V8" stroke="#FBCFE8" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="14" r="2.2" fill="#FEF08A"/></svg>`,
    },
  };

  const p = palette[kind];
  const dotColor = risk === 'high' ? '#EF4444' : risk === 'medium' ? '#F59E0B' : '#10B981';

  return `
    <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-82%);cursor:pointer;">
      <div style="position:relative;width:40px;height:40px;border-radius:14px;background:${p.bg};border:3px solid ${p.border};display:flex;align-items:center;justify-content:center;box-shadow:0 6px 14px rgba(15,23,42,0.32);">
        ${p.svg}
        ${kind !== 'farmer' ? `<span style="position:absolute;top:-4px;right:-4px;width:11px;height:11px;border-radius:50%;background:${dotColor};border:2px solid #fff;"></span>` : ''}
      </div>
      <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:7px solid ${p.border};margin-top:-1px;"></div>
      <div style="margin-top:2px;background:rgba(15,23,42,0.92);color:#FFFFFF;font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.22);line-height:1.2;">
        ${label}${subLabel ? ` <span style="color:#86EFAC;">${subLabel}</span>` : ''}
      </div>
    </div>
  `;
}
