import React from 'react';

interface AnimatedBackgroundProps {
  variant?: 'hero' | 'app';
}

const LEAVES = [
  { left: '6%', size: 22, delay: '0s', duration: '15s', opacity: 0.22 },
  { left: '19%', size: 16, delay: '3s', duration: '18s', opacity: 0.16 },
  { left: '34%', size: 26, delay: '6s', duration: '21s', opacity: 0.14 },
  { left: '52%', size: 18, delay: '1.5s', duration: '16s', opacity: 0.18 },
  { left: '68%', size: 24, delay: '4.5s', duration: '19s', opacity: 0.15 },
  { left: '83%', size: 17, delay: '7.5s', duration: '17s', opacity: 0.2 },
  { left: '93%', size: 21, delay: '2.2s', duration: '20s', opacity: 0.14 },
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
      {/* Drifting soft ambient aurora blobs */}
      <div
        className={`aurora-blob-1 absolute -top-24 -left-24 w-80 h-80 rounded-full blur-3xl ${
          isHero ? 'bg-emerald-300/25' : 'bg-emerald-400/22'
        }`}
      />
      <div
        className={`aurora-blob-2 absolute top-1/3 -right-28 w-96 h-96 rounded-full blur-3xl ${
          isHero ? 'bg-amber-300/22' : 'bg-teal-400/18'
        }`}
      />
      <div
        className={`aurora-blob-3 absolute bottom-10 left-1/4 w-80 h-80 rounded-full blur-3xl ${
          isHero ? 'bg-lime-300/20' : 'bg-amber-300/18'
        }`}
      />

      {/* Subtle dotted grid shimmer */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: isHero
            ? 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)'
            : 'radial-gradient(rgba(18,53,38,0.055) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      />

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

      {/* Soft rolling field wave silhouette at bottom */}
      <svg
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
        className={`absolute bottom-0 left-0 w-[120%] -left-[10%] h-36 field-wave ${
          isHero ? 'opacity-25' : 'opacity-45'
        }`}
      >
        <path
          d="M0,120 C240,60 480,170 720,110 C960,50 1200,150 1440,95 L1440,200 L0,200 Z"
          fill={isHero ? '#064E3B' : '#CBE5D4'}
        />
        <path
          d="M0,145 C320,95 640,185 960,130 C1180,95 1320,140 1440,125 L1440,200 L0,200 Z"
          fill={isHero ? '#10B981' : '#DFEFE4'}
        />
      </svg>
    </div>
  );
};
