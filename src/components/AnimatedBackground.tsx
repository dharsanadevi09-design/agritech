import React from 'react';

interface AnimatedBackgroundProps {
  variant?: 'hero' | 'app';
}

const LEAVES = [
  { left: '8%', size: 20, delay: '0s', duration: '14s', opacity: 0.25 },
  { left: '28%', size: 16, delay: '3.5s', duration: '17s', opacity: 0.18 },
  { left: '54%', size: 22, delay: '1.8s', duration: '15s', opacity: 0.2 },
  { left: '76%', size: 18, delay: '5s', duration: '19s', opacity: 0.19 },
  { left: '91%', size: 20, delay: '2.5s', duration: '16s', opacity: 0.22 },
];

export const AnimatedBackground: React.FC<AnimatedBackgroundProps> = ({
  variant = 'app',
}) => {
  const isHero = variant === 'hero';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {/* Drifting soft ambient glow blobs */}
      <div
        className={`aurora-blob-1 absolute -top-24 -left-24 w-80 h-80 rounded-full blur-3xl ${
          isHero ? 'bg-emerald-300/25' : 'bg-emerald-400/20'
        }`}
      />
      <div
        className={`aurora-blob-2 absolute top-1/4 -right-28 w-96 h-96 rounded-full blur-3xl ${
          isHero ? 'bg-amber-300/20' : 'bg-amber-300/16'
        }`}
      />

      {/* Top Sky: Rotating Warm Sun + Drifting Clouds + Flying Birds */}
      <svg
        viewBox="0 0 1200 220"
        preserveAspectRatio="xMidYMin slice"
        className={`absolute top-0 left-0 w-full h-44 ${
          isHero ? 'opacity-50' : 'opacity-65'
        }`}
      >
        {/* Warm Rotating Sun */}
        <g transform="translate(1030, 72)">
          <g className="sun-spin">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="0"
                y1="-42"
                x2="0"
                y2="-56"
                stroke="#F59E0B"
                strokeWidth="4"
                strokeLinecap="round"
                transform={`rotate(${deg})`}
                opacity="0.7"
              />
            ))}
          </g>
          <circle cx="0" cy="0" r="28" fill="#FBBF24" />
          <circle cx="0" cy="0" r="21" fill="#FDE68A" />
        </g>

        {/* Cloud 1 */}
        <g className="cloud-drift-1" opacity={isHero ? '0.28' : '0.85'}>
          <path
            d="M120 75 Q140 50 175 58 Q195 36 228 50 Q258 48 265 75 Z"
            fill={isHero ? '#D8F3DC' : '#FFFFFF'}
          />
        </g>
        {/* Cloud 2 */}
        <g className="cloud-drift-2" opacity={isHero ? '0.22' : '0.72'}>
          <path
            d="M610 105 Q628 84 656 90 Q672 72 698 84 Q724 84 730 105 Z"
            fill={isHero ? '#D8F3DC' : '#FFFFFF'}
          />
        </g>

        {/* Gliding birds */}
        <g className="birds-glide" stroke={isHero ? '#D8F3DC' : '#1E4631'} strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.55">
          <path d="M290 65 Q297 58 304 65 Q311 58 318 65" />
          <path d="M326 80 Q332 74 338 80 Q344 74 350 80" />
          <path d="M265 88 Q270 83 275 88 Q280 83 285 88" />
        </g>
      </svg>

      {/* Gently floating organic leaf particles */}
      {LEAVES.map((leaf, idx) => (
        <div
          key={idx}
          className="floating-leaf absolute -bottom-10"
          style={{
            left: leaf.left,
            width: leaf.size,
            height: leaf.size,
            opacity: leaf.opacity,
            animationDelay: leaf.delay,
            animationDuration: leaf.duration,
          }}
        >
          <svg viewBox="0 0 32 32" fill="none" className="w-full h-full">
            <path
              d="M7 25C7 14 14 6 26 6C26 18 18 25 7 25Z"
              fill={isHero ? '#86EFAC' : '#2D6A4F'}
            />
            <path
              d="M7 25L21 11"
              stroke={isHero ? '#123526' : '#D8F3DC'}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      ))}

      {/* Bottom Live Animated Farming Scene (Hills + Tractor + Watering Farmer + Swaying Crops!) */}
      <svg
        viewBox="0 0 1440 280"
        preserveAspectRatio="xMidYMax slice"
        className={`absolute bottom-0 left-0 w-full h-72 ${
          isHero ? 'opacity-75' : 'opacity-95'
        }`}
      >
        {/* Distant Green Rolling Hills */}
        <path
          d="M0,175 Q240,100 500,155 T1040,138 T1440,165 L1440,280 L0,280 Z"
          fill={isHero ? '#0B4D35' : '#A7D7BA'}
        />
        <path
          d="M0,198 Q320,138 680,185 T1440,175 L1440,280 L0,280 Z"
          fill={isHero ? '#116144' : '#85C7A0'}
        />

        {/* Animated Tractor Driving Continuously Across the Field */}
        <g className="tractor-drive">
          <g transform="translate(0, 148)">
            {/* Cute exhaust puffs */}
            <circle className="smoke-puff" cx="48" cy="2" r="5" fill={isHero ? '#D8F3DC' : '#FFFFFF'} opacity="0.6" />
            <circle className="smoke-puff-2" cx="44" cy="-6" r="4" fill={isHero ? '#D8F3DC' : '#FFFFFF'} opacity="0.4" />
            {/* Tractor Body */}
            <rect x="8" y="16" width="52" height="22" rx="5" fill="#15803D" />
            <rect x="44" y="6" width="6" height="14" rx="2" fill="#334155" />
            <path d="M10 16 L16 2 H34 L36 16 Z" fill="#166534" />
            <rect x="18" y="5" width="13" height="9" rx="2" fill="#BAE6FD" />
            {/* Front Bumper & Headlight */}
            <circle cx="59" cy="24" r="3" fill="#FDE68A" />
            {/* Spinning Rear Big Wheel */}
            <g transform="translate(18, 40)">
              <g className="wheel-spin">
                <circle cx="0" cy="0" r="14" fill="#1E293B" />
                <circle cx="0" cy="0" r="7" fill="#FBBF24" />
                <line x1="-11" y1="0" x2="11" y2="0" stroke="#475569" strokeWidth="2.5" />
                <line x1="0" y1="-11" x2="0" y2="11" stroke="#475569" strokeWidth="2.5" />
              </g>
            </g>
            {/* Spinning Front Small Wheel */}
            <g transform="translate(52, 44)">
              <g className="wheel-spin">
                <circle cx="0" cy="0" r="9.5" fill="#1E293B" />
                <circle cx="0" cy="0" r="4.5" fill="#FBBF24" />
                <line x1="-7" y1="0" x2="7" y2="0" stroke="#475569" strokeWidth="2" />
              </g>
            </g>
            {/* Small trailer carrying fresh harvest crates */}
            <line x1="-8" y1="36" x2="8" y2="36" stroke="#334155" strokeWidth="3.5" />
            <rect x="-56" y="20" width="48" height="18" rx="3" fill="#92400E" />
            <circle cx="-44" cy="18" r="5" fill="#DC2626" />
            <circle cx="-33" cy="16" r="5.5" fill="#EF4444" />
            <circle cx="-21" cy="18" r="5" fill="#DC2626" />
            <g transform="translate(-32, 42)">
              <g className="wheel-spin">
                <circle cx="0" cy="0" r="9" fill="#1E293B" />
                <circle cx="0" cy="0" r="4" fill="#E2E8F0" />
              </g>
            </g>
          </g>
        </g>

        {/* Farmer Watering Growing Crops on Right Side */}
        <g transform="translate(1160, 152)">
          {/* Farmer hat/turban */}
          <ellipse cx="18" cy="10" rx="13" ry="5" fill="#F59E0B" />
          <circle cx="18" cy="16" r="7" fill="#D97706" />
          {/* Body */}
          <path d="M9 24 H27 L30 50 H6 Z" fill={isHero ? '#86EFAC' : '#FFFFFF'} />
          <rect x="10" y="48" width="6" height="16" rx="2" fill="#1E3A8A" />
          <rect x="20" y="48" width="6" height="16" rx="2" fill="#1E3A8A" />
          {/* Watering arm & can */}
          <path d="M24 28 L42 36" stroke="#D97706" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="38" y="31" width="16" height="12" rx="3" fill="#0284C7" />
          <path d="M54 35 L66 28" stroke="#0284C7" strokeWidth="3.5" strokeLinecap="round" />
          {/* Animated falling water droplets */}
          <g className="water-drop">
            <circle cx="72" cy="34" r="2.6" fill="#38BDF8" />
            <circle cx="78" cy="40" r="2.4" fill="#7DD3FC" />
            <circle cx="70" cy="46" r="2.2" fill="#38BDF8" />
            <circle cx="84" cy="48" r="2.2" fill="#BAE6FD" />
          </g>
        </g>

        {/* Foreground Rich Soil & Field Strip */}
        <path
          d="M0,224 Q360,200 720,222 T1440,214 L1440,280 L0,280 Z"
          fill={isHero ? '#064E3B' : '#40916C'}
        />
        <path
          d="M0,248 Q380,234 760,250 T1440,242 L1440,280 L0,280 Z"
          fill={isHero ? '#052E1E' : '#2D6A4F'}
        />

        {/* Animated Swaying Paddy / Crop Stalks Row */}
        {[90, 175, 260, 380, 490, 620, 740, 860, 990, 1110, 1245, 1345].map((x, idx) => (
          <g
            key={x}
            transform={`translate(${x}, 228)`}
          >
            <g className="crop-sway" style={{ animationDelay: `${idx * 0.25}s` }}>
              <path d="M0 0 Q-4 -14 -9 -22" stroke="#86EFAC" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M0 0 Q1 -18 0 -28" stroke="#4ADE80" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M0 0 Q6 -14 10 -21" stroke="#BBF7D0" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
};
