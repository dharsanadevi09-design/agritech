import React from 'react';
import { CropId } from '../types';

interface ProduceArtworkProps {
  cropId: CropId;
  className?: string;
}

/**
 * Clean studio-white-background shaded vector artwork for all 24
 * Vegetables, Fruits & Flowers — matching the Farmers' Market reference style.
 */
export const ProduceArtwork: React.FC<ProduceArtworkProps> = ({
  cropId,
  className = 'w-full h-24',
}) => {
  const renderArt = () => {
    switch (cropId) {
      case 'tomato':
        return (
          <>
            <ellipse cx="52" cy="80" rx="28" ry="6" fill="#0F172A" opacity="0.08" />
            <ellipse cx="90" cy="80" rx="24" ry="5" fill="#0F172A" opacity="0.08" />
            <circle cx="88" cy="54" r="24" fill="url(#redGloss)" />
            <circle cx="52" cy="50" r="29" fill="url(#redGloss)" />
            <ellipse cx="42" cy="39" rx="9" ry="5" fill="#FFFFFF" opacity="0.45" transform="rotate(-25 42 39)" />
            <path d="M52 24 C45 18 39 22 42 29 C46 26 50 26 52 24 Z" fill="#15803D" />
            <path d="M52 24 C59 17 65 22 61 29 C57 26 54 26 52 24 Z" fill="#16A34A" />
            <path d="M52 24 C51 16 56 14 55 21 Z" fill="#14532D" />
            <path d="M88 33 C84 28 80 31 82 36 Z" fill="#15803D" />
          </>
        );
      case 'onion':
        return (
          <>
            <ellipse cx="64" cy="82" rx="34" ry="6" fill="#0F172A" opacity="0.08" />
            <path d="M90 80 C106 78 112 62 106 49 C101 38 92 34 89 24 C86 34 78 38 74 49 C69 62 76 78 90 80 Z" fill="url(#onionGrad)" />
            <path d="M50 82 C70 80 78 60 72 44 C66 30 56 26 52 14 C48 26 36 31 30 45 C23 61 32 80 50 82 Z" fill="url(#onionGrad)" />
            <path d="M44 26 C38 44 38 66 47 80" stroke="#F3E8FF" strokeWidth="2.5" opacity="0.55" fill="none" />
            <path d="M58 26 C64 44 64 66 55 80" stroke="#581C87" strokeWidth="1.5" opacity="0.3" fill="none" />
          </>
        );
      case 'potato':
        return (
          <>
            <ellipse cx="68" cy="80" rx="40" ry="6" fill="#0F172A" opacity="0.08" />
            <ellipse cx="86" cy="58" rx="26" ry="20" fill="url(#potatoGrad)" transform="rotate(-14 86 58)" />
            <ellipse cx="48" cy="52" rx="30" ry="23" fill="url(#potatoGrad)" transform="rotate(8 48 52)" />
            <circle cx="38" cy="44" r="2.2" fill="#78350F" opacity="0.5" />
            <circle cx="58" cy="56" r="2" fill="#78350F" opacity="0.45" />
            <circle cx="88" cy="52" r="2" fill="#78350F" opacity="0.45" />
            <ellipse cx="40" cy="40" rx="10" ry="4" fill="#FEF3C7" opacity="0.35" transform="rotate(-15 40 40)" />
          </>
        );
      case 'chilli':
        return (
          <>
            <ellipse cx="70" cy="82" rx="38" ry="5" fill="#0F172A" opacity="0.08" />
            <path d="M26 32 C46 38 72 54 102 68 C84 74 52 64 30 44 Z" fill="url(#greenGloss)" />
            <path d="M34 22 C56 30 82 42 108 48 C90 58 60 52 38 36 Z" fill="#16A34A" />
            <path d="M26 32 C20 26 18 22 22 18" stroke="#14532D" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <path d="M34 22 C28 16 27 12 31 10" stroke="#14532D" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <path d="M44 34 C62 42 78 48 92 50" stroke="#BBF7D0" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" fill="none" />
          </>
        );
      case 'brinjal':
        return (
          <>
            <ellipse cx="66" cy="82" rx="34" ry="6" fill="#0F172A" opacity="0.08" />
            <path d="M38 24 C66 28 96 42 98 62 C99 78 82 84 64 78 C42 70 30 48 38 24 Z" fill="url(#brinjalGrad)" />
            <path d="M32 22 C44 16 54 20 58 32 C50 34 42 36 32 34 Z" fill="#15803D" />
            <path d="M36 20 L26 12" stroke="#14532D" strokeWidth="5" strokeLinecap="round" />
            <ellipse cx="62" cy="52" rx="16" ry="5" fill="#E9D5FF" opacity="0.32" transform="rotate(22 62 52)" />
          </>
        );
      case 'carrot':
        return (
          <>
            <ellipse cx="68" cy="82" rx="38" ry="5" fill="#0F172A" opacity="0.08" />
            <path d="M34 30 C44 16 62 24 68 32 L106 72 C108 75 104 78 100 76 L34 44 Z" fill="url(#carrotGrad)" />
            <path d="M32 32 C24 22 18 18 12 22 M34 28 C28 16 24 12 20 12 M36 28 C34 18 36 12 40 12" stroke="#16A34A" strokeWidth="4" strokeLinecap="round" fill="none" />
            <line x1="56" y1="36" x2="52" y2="48" stroke="#9A3412" strokeWidth="2" opacity="0.35" strokeLinecap="round" />
            <line x1="72" y1="48" x2="68" y2="57" stroke="#9A3412" strokeWidth="2" opacity="0.35" strokeLinecap="round" />
          </>
        );
      case 'drumstick':
        return (
          <>
            <ellipse cx="68" cy="80" rx="44" ry="5" fill="#0F172A" opacity="0.07" />
            <path d="M18 60 L114 26" stroke="#15803D" strokeWidth="9" strokeLinecap="round" />
            <path d="M16 46 L110 14" stroke="#22C55E" strokeWidth="8.5" strokeLinecap="round" />
            <path d="M26 70 L116 42" stroke="#166534" strokeWidth="8" strokeLinecap="round" />
            <path d="M22 44 L106 16" stroke="#BBF7D0" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
          </>
        );
      case 'cabbage':
        return (
          <>
            <ellipse cx="66" cy="82" rx="36" ry="6" fill="#0F172A" opacity="0.08" />
            <circle cx="66" cy="48" r="32" fill="#16A34A" />
            <circle cx="66" cy="48" r="25" fill="#4ADE80" />
            <path d="M42 46 C48 26 74 22 86 38 C76 52 52 58 42 46 Z" fill="#BBF7D0" opacity="0.8" />
            <path d="M48 64 C62 72 80 66 90 50" stroke="#15803D" strokeWidth="2.5" fill="none" />
            <path d="M44 36 C56 30 74 34 82 44" stroke="#16A34A" strokeWidth="2" fill="none" />
          </>
        );
      case 'okra':
        return (
          <>
            <ellipse cx="68" cy="82" rx="38" ry="5" fill="#0F172A" opacity="0.08" />
            <path d="M26 62 C44 48 68 34 102 22 C108 26 84 48 36 70 Z" fill="#15803D" />
            <path d="M20 48 C40 34 66 24 98 16 C100 22 76 38 28 56 Z" fill="#22C55E" />
            <path d="M34 72 C56 60 80 48 112 40 C110 46 86 64 42 78 Z" fill="#16A34A" />
            <path d="M28 46 L76 26" stroke="#DCFCE7" strokeWidth="2" opacity="0.65" strokeLinecap="round" />
          </>
        );
      case 'banana':
        return (
          <>
            <ellipse cx="68" cy="82" rx="38" ry="6" fill="#0F172A" opacity="0.08" />
            <path d="M26 42 C36 76 76 80 108 54 C84 62 52 60 36 32 Z" fill="url(#bananaGrad)" />
            <path d="M34 32 C46 66 82 68 110 40 C86 50 56 48 42 22 Z" fill="url(#bananaGrad)" />
            <path d="M24 42 L34 26 L44 20" stroke="#78350F" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </>
        );
      case 'mango':
        return (
          <>
            <ellipse cx="66" cy="82" rx="34" ry="6" fill="#0F172A" opacity="0.08" />
            <path d="M40 28 C66 16 98 28 98 54 C98 76 70 84 48 76 C28 68 24 40 40 28 Z" fill="url(#mangoGrad)" />
            <path d="M44 26 C32 14 20 14 14 24 C26 28 36 28 44 26 Z" fill="#15803D" />
            <ellipse cx="52" cy="40" rx="12" ry="6" fill="#FEF9C3" opacity="0.5" transform="rotate(-18 52 40)" />
          </>
        );
      case 'grapes':
        return (
          <>
            <ellipse cx="68" cy="84" rx="28" ry="5" fill="#0F172A" opacity="0.08" />
            <path d="M68 16 C76 12 86 14 88 22 C78 24 72 22 68 16 Z" fill="#15803D" />
            <path d="M66 12 L68 26" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
            {[
              [48, 34], [64, 34], [80, 34],
              [54, 48], [68, 48], [82, 48],
              [60, 62], [74, 62],
              [67, 74],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="9.5" fill="url(#grapeGrad)" />
            ))}
          </>
        );
      case 'apple':
        return (
          <>
            <ellipse cx="64" cy="82" rx="34" ry="6" fill="#0F172A" opacity="0.08" />
            <circle cx="84" cy="54" r="22" fill="#FEF3C7" stroke="#DC2626" strokeWidth="4" />
            <circle cx="80" cy="54" r="2" fill="#451A03" />
            <circle cx="88" cy="54" r="2" fill="#451A03" />
            <path d="M52 28 C34 22 22 38 26 58 C28 74 44 82 54 76 C64 82 78 74 80 58 C84 38 70 22 52 28 Z" fill="url(#redGloss)" />
            <path d="M52 28 L55 15" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M54 20 C64 14 72 18 70 24 C64 26 58 24 54 20 Z" fill="#16A34A" />
          </>
        );
      case 'pomegranate':
        return (
          <>
            <ellipse cx="66" cy="82" rx="32" ry="6" fill="#0F172A" opacity="0.08" />
            <path d="M56 18 L60 26 L66 18 L72 26 L76 18 L74 30 H58 Z" fill="#9F1239" />
            <circle cx="66" cy="52" r="29" fill="url(#pomGrad)" />
            <ellipse cx="52" cy="40" rx="8" ry="4" fill="#FECDD3" opacity="0.45" transform="rotate(-25 52 40)" />
          </>
        );
      case 'guava':
        return (
          <>
            <ellipse cx="66" cy="82" rx="34" ry="6" fill="#0F172A" opacity="0.08" />
            <circle cx="84" cy="56" r="22" fill="#FB7185" stroke="#65A30D" strokeWidth="4.5" />
            <circle cx="52" cy="50" r="28" fill="url(#guavaGrad)" />
            <path d="M52 22 C44 12 34 12 30 20 C38 24 46 24 52 22 Z" fill="#15803D" />
          </>
        );
      case 'watermelon':
        return (
          <>
            <ellipse cx="66" cy="82" rx="42" ry="6" fill="#0F172A" opacity="0.08" />
            <path d="M18 40 A48 44 0 0 0 114 40 Z" fill="#15803D" />
            <path d="M24 40 A42 38 0 0 0 108 40 Z" fill="#DCFCE7" />
            <path d="M28 40 A38 34 0 0 0 104 40 Z" fill="#E11D48" />
            {[[46, 52], [58, 60], [68, 50], [78, 60], [88, 52]].map(([x, y], i) => (
              <ellipse key={i} cx={x} cy={y} rx="2.2" ry="3.2" fill="#1C1917" />
            ))}
          </>
        );
      case 'papaya':
        return (
          <>
            <ellipse cx="66" cy="82" rx="38" ry="6" fill="#0F172A" opacity="0.08" />
            <ellipse cx="64" cy="50" rx="38" ry="23" fill="url(#papayaGrad)" transform="rotate(-14 64 50)" />
            <ellipse cx="64" cy="50" rx="22" ry="11" fill="#FB923C" transform="rotate(-14 64 50)" />
            {[[54, 52], [60, 48], [66, 52], [72, 47], [63, 55]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="2.2" fill="#1C1917" />
            ))}
          </>
        );
      case 'jasmine':
        return (
          <>
            <ellipse cx="66" cy="82" rx="34" ry="6" fill="#0F172A" opacity="0.07" />
            <circle cx="66" cy="48" r="28" fill="#ECFDF5" />
            {[[50, 44], [80, 44], [65, 32], [65, 60], [48, 60], [82, 60]].map(([cx, cy], i) => (
              <g key={i} transform={`translate(${cx},${cy})`}>
                {[0, 72, 144, 216, 288].map((deg) => (
                  <ellipse key={deg} cx="0" cy="-7" rx="4.5" ry="7" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" transform={`rotate(${deg})`} />
                ))}
                <circle cx="0" cy="0" r="3.5" fill="#FDE68A" />
              </g>
            ))}
          </>
        );
      case 'rose':
        return (
          <>
            <ellipse cx="66" cy="84" rx="26" ry="5" fill="#0F172A" opacity="0.08" />
            <path d="M66 56 L66 84" stroke="#15803D" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M66 72 C52 68 46 60 50 56 C58 58 64 64 66 72 Z" fill="#16A34A" />
            <path d="M66 68 C80 64 86 56 82 52 C74 54 68 60 66 68 Z" fill="#15803D" />
            <circle cx="66" cy="40" r="23" fill="#E11D48" />
            <circle cx="66" cy="39" r="16" fill="#FB7185" />
            <path d="M58 38 C60 30 74 30 72 42 C68 48 56 46 58 38 Z" fill="#BE123C" />
            <path d="M62 37 C64 33 70 34 69 40" stroke="#FFE4E6" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </>
        );
      case 'marigold':
        return (
          <>
            <ellipse cx="66" cy="82" rx="34" ry="5" fill="#0F172A" opacity="0.08" />
            <g transform="translate(66,48)">
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                <ellipse key={deg} cx="0" cy="-22" rx="7" ry="12" fill="#F59E0B" transform={`rotate(${deg})`} />
              ))}
              {[15, 55, 95, 135, 175, 215, 255, 295, 335].map((deg) => (
                <ellipse key={deg} cx="0" cy="-14" rx="6" ry="9" fill="#FBBF24" transform={`rotate(${deg})`} />
              ))}
              <circle cx="0" cy="0" r="10" fill="#EA580C" />
              <circle cx="0" cy="0" r="5" fill="#FDE047" />
            </g>
          </>
        );
      case 'tuberose':
        return (
          <>
            <ellipse cx="66" cy="82" rx="28" ry="5" fill="#0F172A" opacity="0.07" />
            <path d="M66 20 L66 80" stroke="#15803D" strokeWidth="4" strokeLinecap="round" />
            {[[58, 28], [74, 38], [58, 50], [74, 62]].map(([cx, cy], i) => (
              <g key={i} transform={`translate(${cx},${cy})`}>
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <ellipse key={deg} cx="0" cy="-8" rx="4" ry="8" fill="#FFFFFF" stroke="#A7F3D0" strokeWidth="1" transform={`rotate(${deg})`} />
                ))}
                <circle cx="0" cy="0" r="3" fill="#FACC15" />
              </g>
            ))}
          </>
        );
      case 'chrysanthemum':
        return (
          <>
            <ellipse cx="66" cy="82" rx="34" ry="5" fill="#0F172A" opacity="0.08" />
            <g transform="translate(66,48)">
              {[0, 22, 45, 67, 90, 112, 135, 157, 180, 202, 225, 247, 270, 292, 315, 337].map((deg) => (
                <ellipse key={deg} cx="0" cy="-21" rx="4" ry="13" fill="#FACC15" stroke="#D97706" strokeWidth="0.6" transform={`rotate(${deg})`} />
              ))}
              <circle cx="0" cy="0" r="10" fill="#B45309" />
              <circle cx="0" cy="0" r="6" fill="#FDE68A" />
            </g>
          </>
        );
      case 'crossandra':
        return (
          <>
            <ellipse cx="66" cy="82" rx="34" ry="6" fill="#0F172A" opacity="0.07" />
            {[[52, 46], [80, 44], [66, 32], [66, 60]].map(([cx, cy], i) => (
              <g key={i} transform={`translate(${cx},${cy})`}>
                <ellipse cx="0" cy="-10" rx="8" ry="10" fill="#FB923C" />
                <ellipse cx="-8" cy="-2" rx="7" ry="8" fill="#EA580C" />
                <ellipse cx="8" cy="-2" rx="7" ry="8" fill="#F97316" />
                <circle cx="0" cy="2" r="3" fill="#FEF08A" />
              </g>
            ))}
          </>
        );
      case 'lotus':
        return (
          <>
            <ellipse cx="66" cy="78" rx="42" ry="9" fill="#15803D" opacity="0.25" />
            <g transform="translate(66,58)">
              <ellipse cx="-26" cy="-6" rx="18" ry="10" fill="#F472B6" transform="rotate(24 -26 -6)" />
              <ellipse cx="26" cy="-6" rx="18" ry="10" fill="#F472B6" transform="rotate(-24 26 -6)" />
              <ellipse cx="-14" cy="-16" rx="14" ry="20" fill="#EC4899" transform="rotate(-22 -14 -16)" />
              <ellipse cx="14" cy="-16" rx="14" ry="20" fill="#EC4899" transform="rotate(22 14 -16)" />
              <ellipse cx="0" cy="-20" rx="12" ry="24" fill="#FBCFE8" stroke="#DB2777" strokeWidth="1" />
              <ellipse cx="0" cy="-6" rx="7" ry="4" fill="#FACC15" />
            </g>
          </>
        );
      // ===== NEW STUDIO ARTWORK FOR 40 ADDED FRUITS, VEGGIES & FLOWERS =====
      case 'orange':
        return (
          <>
            <ellipse cx="66" cy="82" rx="36" ry="6" fill="#0F172A" opacity="0.08" />
            <circle cx="84" cy="54" r="21" fill="#FED7AA" stroke="#EA580C" strokeWidth="4.5" />
            <path d="M84 37V71M67 54H101M72 42L96 66M96 42L72 66" stroke="#FB923C" strokeWidth="2" opacity="0.65" />
            <circle cx="52" cy="50" r="28" fill="#F97316" />
            <ellipse cx="42" cy="39" rx="8" ry="4.5" fill="#FFEDD5" opacity="0.5" transform="rotate(-25 42 39)" />
            <path d="M52 22 C60 12 72 14 70 22 C62 24 56 24 52 22 Z" fill="#15803D" />
          </>
        );
      case 'muskmelon':
        return (
          <>
            <ellipse cx="66" cy="82" rx="38" ry="6" fill="#0F172A" opacity="0.08" />
            <circle cx="64" cy="49" r="30" fill="#FCD34D" stroke="#D97706" strokeWidth="2" />
            <path d="M40 34 Q64 49 88 34 M40 64 Q64 49 88 64 M64 19 V79" stroke="#D97706" strokeWidth="1.5" opacity="0.45" fill="none" />
          </>
        );
      case 'pineapple':
        return (
          <>
            <ellipse cx="66" cy="84" rx="28" ry="5" fill="#0F172A" opacity="0.08" />
            <path d="M54 34 L42 10 L58 26 L66 6 L74 26 L90 10 L78 34 Z" fill="#16A34A" />
            <ellipse cx="66" cy="56" rx="24" ry="26" fill="#F59E0B" />
            <path d="M48 44 L84 68 M48 68 L84 44 M44 56 H88" stroke="#92400E" strokeWidth="2" opacity="0.45" />
          </>
        );
      case 'sapota':
        return (
          <>
            <ellipse cx="66" cy="82" rx="34" ry="6" fill="#0F172A" opacity="0.08" />
            <ellipse cx="52" cy="52" rx="24" ry="22" fill="#B45309" />
            <ellipse cx="82" cy="56" rx="21" ry="19" fill="#92400E" />
            <ellipse cx="46" cy="42" rx="7" ry="3.5" fill="#FDE68A" opacity="0.35" transform="rotate(-20 46 42)" />
          </>
        );
      case 'lemon':
        return (
          <>
            <ellipse cx="66" cy="82" rx="34" ry="6" fill="#0F172A" opacity="0.08" />
            <ellipse cx="52" cy="52" rx="26" ry="21" fill="#FACC15" transform="rotate(-14 52 52)" />
            <circle cx="84" cy="56" r="19" fill="#FEF9C3" stroke="#EAB308" strokeWidth="4" />
            <path d="M84 41V71M69 56H99" stroke="#FACC15" strokeWidth="2" opacity="0.6" />
          </>
        );
      case 'sweet_lime':
        return (
          <>
            <ellipse cx="66" cy="82" rx="34" ry="6" fill="#0F172A" opacity="0.08" />
            <circle cx="52" cy="50" r="27" fill="#A3E635" stroke="#65A30D" strokeWidth="2" />
            <circle cx="84" cy="55" r="20" fill="#ECFCCB" stroke="#84CC16" strokeWidth="4" />
            <path d="M52 23 C60 13 70 15 68 23 Z" fill="#15803D" />
          </>
        );
      case 'jackfruit':
        return (
          <>
            <ellipse cx="66" cy="82" rx="40" ry="6" fill="#0F172A" opacity="0.08" />
            <ellipse cx="66" cy="50" rx="38" ry="26" fill="#84CC16" stroke="#4D7C0F" strokeWidth="2.5" />
            {[[42, 42], [56, 38], [72, 38], [86, 44], [48, 56], [64, 54], [80, 58]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="3" fill="#4D7C0F" opacity="0.55" />
            ))}
          </>
        );
      case 'custard_apple':
        return (
          <>
            <ellipse cx="66" cy="82" rx="32" ry="6" fill="#0F172A" opacity="0.08" />
            <circle cx="66" cy="50" r="29" fill="#65A30D" />
            {[[52, 38], [68, 36], [80, 44], [50, 54], [64, 52], [78, 58], [58, 66], [70, 66]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="7.5" fill="#BEF264" stroke="#3F6212" strokeWidth="1.2" />
            ))}
          </>
        );
      case 'amla':
        return (
          <>
            <ellipse cx="66" cy="82" rx="36" ry="5" fill="#0F172A" opacity="0.08" />
            <circle cx="48" cy="54" r="18" fill="#A3E635" stroke="#65A30D" strokeWidth="1.5" />
            <circle cx="80" cy="56" r="17" fill="#84CC16" stroke="#4D7C0F" strokeWidth="1.5" />
            <circle cx="64" cy="36" r="16" fill="#BEF264" stroke="#65A30D" strokeWidth="1.5" />
          </>
        );
      case 'dragon_fruit':
        return (
          <>
            <ellipse cx="66" cy="82" rx="34" ry="6" fill="#0F172A" opacity="0.08" />
            <ellipse cx="52" cy="50" rx="22" ry="29" fill="#DB2777" />
            <path d="M36 30 L26 24 M68 30 L78 24 M34 52 L22 50 M70 52 L82 50" stroke="#22C55E" strokeWidth="4.5" strokeLinecap="round" />
            <ellipse cx="86" cy="54" rx="20" ry="24" fill="#FFFFFF" stroke="#DB2777" strokeWidth="4" />
            {[[80, 46], [90, 48], [84, 56], [90, 62], [79, 60]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="1.8" fill="#1C1917" />
            ))}
          </>
        );
      case 'fig':
        return (
          <>
            <ellipse cx="66" cy="82" rx="32" ry="6" fill="#0F172A" opacity="0.08" />
            <path d="M52 24 C66 36 74 52 72 68 C70 80 34 80 32 68 C30 52 38 36 52 24 Z" fill="#6B21A8" />
            <circle cx="84" cy="58" r="19" fill="#FB7185" stroke="#581C87" strokeWidth="4" />
          </>
        );
      case 'pear':
        return (
          <>
            <ellipse cx="66" cy="82" rx="30" ry="6" fill="#0F172A" opacity="0.08" />
            <path d="M66 22 C76 22 76 38 86 50 C96 62 88 80 66 80 C44 80 36 62 46 50 C56 38 56 22 66 22 Z" fill="#A3E635" stroke="#65A30D" strokeWidth="1.5" />
            <path d="M66 22 V12" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M67 16 C75 11 82 15 79 21 Z" fill="#15803D" />
          </>
        );
      case 'small_onion':
        return (
          <>
            <ellipse cx="66" cy="82" rx="36" ry="5" fill="#0F172A" opacity="0.08" />
            {[[42, 56, 15], [64, 52, 16], [86, 58, 14], [54, 42, 13], [74, 44, 13]].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="url(#onionGrad)" />
            ))}
          </>
        );
      case 'beetroot':
        return (
          <>
            <ellipse cx="66" cy="82" rx="30" ry="6" fill="#0F172A" opacity="0.08" />
            <path d="M66 26 C56 12 44 10 40 16 M66 26 C68 10 78 8 84 16" stroke="#15803D" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            <circle cx="66" cy="52" r="27" fill="#9F1239" />
            <ellipse cx="56" cy="40" rx="8" ry="4" fill="#FECDD3" opacity="0.35" transform="rotate(-25 56 40)" />
          </>
        );
      case 'cauliflower':
        return (
          <>
            <ellipse cx="66" cy="82" rx="36" ry="6" fill="#0F172A" opacity="0.08" />
            <path d="M28 52 C28 74 44 82 66 82 C88 82 104 74 104 52 Z" fill="#22C55E" />
            <circle cx="52" cy="44" r="18" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
            <circle cx="80" cy="44" r="18" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
            <circle cx="66" cy="34" r="20" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          </>
        );
      case 'beans':
      case 'broad_beans':
      case 'cluster_beans':
        return (
          <>
            <ellipse cx="66" cy="80" rx="40" ry="5" fill="#0F172A" opacity="0.08" />
            <path d="M22 62 C50 42 78 30 112 22" stroke="#15803D" strokeWidth="9" strokeLinecap="round" fill="none" />
            <path d="M20 46 C48 28 78 24 108 32" stroke="#22C55E" strokeWidth="8.5" strokeLinecap="round" fill="none" />
            <path d="M28 72 C56 54 84 46 114 48" stroke="#16A34A" strokeWidth="8" strokeLinecap="round" fill="none" />
          </>
        );
      case 'bottle_gourd':
      case 'snake_gourd':
        return (
          <>
            <ellipse cx="66" cy="82" rx="40" ry="5" fill="#0F172A" opacity="0.08" />
            <path d="M24 58 C42 26 78 20 110 38 C114 54 96 74 72 68 C48 64 32 72 24 58 Z" fill="#84CC16" stroke="#4D7C0F" strokeWidth="2" />
            <ellipse cx="60" cy="42" rx="18" ry="5" fill="#ECFCCB" opacity="0.55" transform="rotate(-12 60 42)" />
          </>
        );
      case 'bitter_gourd':
      case 'ridge_gourd':
      case 'cucumber':
        return (
          <>
            <ellipse cx="66" cy="82" rx="40" ry="5" fill="#0F172A" opacity="0.08" />
            <ellipse cx="66" cy="50" rx="44" ry="18" fill={cropId === 'cucumber' ? '#22C55E' : '#15803D'} transform="rotate(-14 66 50)" />
            <path d="M32 58 L98 40" stroke="#86EFAC" strokeWidth="3.5" strokeDasharray="6 5" opacity="0.6" />
          </>
        );
      case 'ash_gourd':
        return (
          <>
            <ellipse cx="66" cy="82" rx="38" ry="6" fill="#0F172A" opacity="0.08" />
            <ellipse cx="66" cy="50" rx="36" ry="26" fill="#D9F99D" stroke="#65A30D" strokeWidth="2.5" />
            <path d="M66 24 V16" stroke="#4D7C0F" strokeWidth="4" strokeLinecap="round" />
          </>
        );
      case 'pumpkin':
        return (
          <>
            <ellipse cx="66" cy="82" rx="38" ry="6" fill="#0F172A" opacity="0.08" />
            <path d="M66 28 V14" stroke="#15803D" strokeWidth="5" strokeLinecap="round" />
            <ellipse cx="48" cy="52" rx="22" ry="26" fill="#EA580C" />
            <ellipse cx="84" cy="52" rx="22" ry="26" fill="#EA580C" />
            <ellipse cx="66" cy="52" rx="22" ry="28" fill="#F97316" stroke="#C2410C" strokeWidth="1.5" />
          </>
        );
      case 'radish':
        return (
          <>
            <ellipse cx="66" cy="82" rx="30" ry="5" fill="#0F172A" opacity="0.08" />
            <path d="M66 26 C56 10 44 10 40 18 M66 26 C74 8 86 10 88 18" stroke="#16A34A" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            <path d="M50 28 H82 L66 80 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          </>
        );
      case 'sweet_potato':
        return (
          <>
            <ellipse cx="66" cy="82" rx="38" ry="5" fill="#0F172A" opacity="0.08" />
            <ellipse cx="66" cy="50" rx="40" ry="20" fill="#BE123C" transform="rotate(-12 66 50)" />
            <ellipse cx="58" cy="44" rx="14" ry="5" fill="#FECDD3" opacity="0.35" transform="rotate(-12 58 44)" />
          </>
        );
      case 'tapioca':
      case 'yam':
        return (
          <>
            <ellipse cx="66" cy="82" rx="38" ry="6" fill="#0F172A" opacity="0.08" />
            <ellipse cx="66" cy="52" rx="38" ry="22" fill={cropId === 'yam' ? '#78350F' : '#A16207'} transform="rotate(-8 66 52)" />
            <ellipse cx="60" cy="44" rx="14" ry="5" fill="#FEF3C7" opacity="0.28" transform="rotate(-8 60 44)" />
          </>
        );
      case 'raw_banana':
        return (
          <>
            <ellipse cx="66" cy="82" rx="38" ry="6" fill="#0F172A" opacity="0.08" />
            <path d="M26 42 C36 76 76 80 108 54 C84 62 52 60 36 32 Z" fill="#65A30D" />
            <path d="M34 32 C46 66 82 68 110 40 C86 50 56 48 42 22 Z" fill="#84CC16" />
          </>
        );
      case 'garlic':
        return (
          <>
            <ellipse cx="66" cy="82" rx="32" ry="6" fill="#0F172A" opacity="0.08" />
            <path d="M66 16 C60 28 38 38 38 56 C38 72 50 80 66 80 C82 80 94 72 94 56 C94 38 72 28 66 16 Z" fill="#FAF8F5" stroke="#D6D3D1" strokeWidth="2" />
            <path d="M66 18 C54 38 54 64 58 78 M66 18 C78 38 78 64 74 78" stroke="#D6D3D1" strokeWidth="1.8" fill="none" />
          </>
        );
      case 'ginger':
        return (
          <>
            <ellipse cx="66" cy="82" rx="36" ry="5" fill="#0F172A" opacity="0.08" />
            <path d="M30 60 C26 44 46 38 58 46 C62 28 84 26 88 42 C104 38 110 56 94 66 C76 76 40 76 30 60 Z" fill="#D97706" stroke="#92400E" strokeWidth="2" />
          </>
        );
      case 'coconut':
        return (
          <>
            <ellipse cx="66" cy="82" rx="36" ry="6" fill="#0F172A" opacity="0.08" />
            <circle cx="52" cy="52" r="27" fill="#78350F" />
            <circle cx="84" cy="56" r="21" fill="#FFFFFF" stroke="#78350F" strokeWidth="6" />
          </>
        );
      case 'hibiscus':
        return (
          <>
            <ellipse cx="66" cy="82" rx="34" ry="6" fill="#0F172A" opacity="0.07" />
            <g transform="translate(66,48)">
              {[0, 72, 144, 216, 288].map((deg) => (
                <ellipse key={deg} cx="0" cy="-18" rx="13" ry="18" fill="#DC2626" transform={`rotate(${deg})`} />
              ))}
              <circle cx="0" cy="0" r="8" fill="#7F1D1D" />
              <line x1="0" y1="0" x2="18" y2="-18" stroke="#FDE047" strokeWidth="3.5" strokeLinecap="round" />
            </g>
          </>
        );
      case 'mullai':
        return (
          <>
            <ellipse cx="66" cy="82" rx="34" ry="6" fill="#0F172A" opacity="0.07" />
            <circle cx="66" cy="48" r="28" fill="#F0FDFA" />
            {[[52, 42], [80, 44], [66, 30], [66, 62], [50, 58]].map(([cx, cy], i) => (
              <g key={i} transform={`translate(${cx},${cy})`}>
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <ellipse key={deg} cx="0" cy="-7" rx="3.2" ry="8" fill="#FFFFFF" stroke="#99F6E4" strokeWidth="1" transform={`rotate(${deg})`} />
                ))}
                <circle cx="0" cy="0" r="2.8" fill="#14B8A6" />
              </g>
            ))}
          </>
        );
      case 'nerium':
        return (
          <>
            <ellipse cx="66" cy="82" rx="32" ry="6" fill="#0F172A" opacity="0.07" />
            <g transform="translate(66,48)">
              {[0, 72, 144, 216, 288].map((deg) => (
                <ellipse key={deg} cx="0" cy="-17" rx="11" ry="17" fill="#EC4899" transform={`rotate(${deg})`} />
              ))}
              <circle cx="0" cy="0" r="7" fill="#FCE7F3" />
            </g>
          </>
        );
      case 'globe_amaranth':
        return (
          <>
            <ellipse cx="66" cy="82" rx="32" ry="5" fill="#0F172A" opacity="0.07" />
            <circle cx="52" cy="46" r="16" fill="#9333EA" />
            <circle cx="80" cy="44" r="16" fill="#A855F7" />
            <circle cx="66" cy="62" r="15" fill="#7E22CE" />
          </>
        );
      case 'sunflower':
        return (
          <>
            <ellipse cx="66" cy="82" rx="34" ry="5" fill="#0F172A" opacity="0.08" />
            <g transform="translate(66,48)">
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                <ellipse key={deg} cx="0" cy="-22" rx="6" ry="13" fill="#FACC15" transform={`rotate(${deg})`} />
              ))}
              <circle cx="0" cy="0" r="14" fill="#78350F" />
              <circle cx="0" cy="0" r="9" fill="#92400E" />
            </g>
          </>
        );
      case 'lily':
        return (
          <>
            <ellipse cx="66" cy="82" rx="32" ry="5" fill="#0F172A" opacity="0.07" />
            <g transform="translate(66,48)">
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <ellipse key={deg} cx="0" cy="-18" rx="7" ry="19" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.5" transform={`rotate(${deg})`} />
              ))}
              <circle cx="0" cy="0" r="6" fill="#F59E0B" />
            </g>
          </>
        );
      case 'daffodil':
        return (
          <>
            <ellipse cx="66" cy="82" rx="32" ry="5" fill="#0F172A" opacity="0.07" />
            <g transform="translate(66,48)">
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <ellipse key={deg} cx="0" cy="-18" rx="8" ry="16" fill="#FEF08A" stroke="#EAB308" strokeWidth="1" transform={`rotate(${deg})`} />
              ))}
              <circle cx="0" cy="0" r="11" fill="#F59E0B" stroke="#D97706" strokeWidth="2" />
            </g>
          </>
        );
    }
  };

  return (
    <svg viewBox="0 0 132 94" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="redGloss" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#F87171" />
          <stop offset="55%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#991B1B" />
        </radialGradient>
        <radialGradient id="onionGrad" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#E9D5FF" />
          <stop offset="55%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#6B21A8" />
        </radialGradient>
        <radialGradient id="potatoGrad" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="60%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </radialGradient>
        <linearGradient id="greenGloss" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#15803D" />
        </linearGradient>
        <radialGradient id="brinjalGrad" cx="35%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="55%" stopColor="#6B21A8" />
          <stop offset="100%" stopColor="#3B0764" />
        </radialGradient>
        <linearGradient id="carrotGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#C2410C" />
        </linearGradient>
        <linearGradient id="bananaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="65%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#CA8A04" />
        </linearGradient>
        <radialGradient id="mangoGrad" cx="30%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="48%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#DC2626" />
        </radialGradient>
        <radialGradient id="grapeGrad" cx="30%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="55%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#3B0764" />
        </radialGradient>
        <radialGradient id="pomGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="60%" stopColor="#BE123C" />
          <stop offset="100%" stopColor="#881337" />
        </radialGradient>
        <radialGradient id="guavaGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#BEF264" />
          <stop offset="65%" stopColor="#65A30D" />
          <stop offset="100%" stopColor="#3F6212" />
        </radialGradient>
        <linearGradient id="papayaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#84CC16" />
          <stop offset="60%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#C2410C" />
        </linearGradient>
      </defs>
      {renderArt()}
    </svg>
  );
};
