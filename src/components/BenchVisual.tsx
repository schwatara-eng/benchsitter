import { useState } from 'react';
import type { BenchSpot } from '../types/bench';

interface BenchCardVisualProps {
  spot: BenchSpot;
  className?: string;
}

export function BenchArchitecturalPlate({ spot, className = '' }: { spot: BenchSpot; className?: string }) {
  const { ergonomics, indexNumber, shortName, bestTime } = spot;
  const isSunset = bestTime === 'sunset';
  const isAfternoon = bestTime === 'afternoon';

  const bgTone = isSunset
    ? 'from-[#F4EDE1] to-[#E6DCCB]'
    : isAfternoon
      ? 'from-[#EEF1EC] to-[#E1E7DF]'
      : 'from-[#F5F3EC] to-[#EAE6DA]';

  const sunCx = bestTime === 'morning' ? 110 : bestTime === 'afternoon' ? 240 : 330;
  const sunCy = bestTime === 'sunset' ? 118 : 66;

  return (
    <div
      className={`relative w-full h-full bg-gradient-to-b ${bgTone} overflow-hidden select-none flex flex-col justify-between ${className}`}
      role="img"
      aria-label={`${spot.name} 건축 입면 일러스트`}
    >
      <svg viewBox="0 0 400 300" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id={`grid-${spot.id}`} width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1B4332" strokeOpacity="0.06" strokeWidth="0.7" />
          </pattern>
        </defs>

        <rect width="400" height="300" fill={`url(#grid-${spot.id})`} />

        {/* Horizon & Terrain Contour */}
        <path
          d="M0 218 Q 95 204, 195 214 T 400 210 L 400 300 L 0 300 Z"
          fill="#DFDDD2"
          fillOpacity="0.65"
        />
        <line x1="0" y1="224" x2="400" y2="224" stroke="#1A1D1A" strokeOpacity="0.22" strokeWidth="1" />

        {/* Sun / Light Angle Rays */}
        <circle
          cx={sunCx}
          cy={sunCy}
          r={isSunset ? 18 : 14}
          fill={isSunset ? '#B4693E' : '#8C6239'}
          fillOpacity="0.22"
          stroke={isSunset ? '#B4693E' : '#8C6239'}
          strokeWidth="1"
          strokeOpacity="0.6"
        />
        <line
          x1={sunCx}
          y1={sunCy + 16}
          x2="205"
          y2="188"
          stroke="#8C6239"
          strokeDasharray="3 4"
          strokeWidth="0.9"
          strokeOpacity="0.45"
        />

        {/* Canopy Architecture by Type */}
        {ergonomics.canopyType === 'pine' && (
          <g stroke="#1B4332" fill="none" strokeOpacity="0.55">
            <path d="M88 224 L 92 105" strokeWidth="3.2" stroke="#5C4A38" />
            <path d="M92 128 Q 62 110, 42 122" strokeWidth="1.3" />
            <path d="M92 112 Q 134 90, 170 105" strokeWidth="1.3" />
            <ellipse cx="75" cy="96" rx="46" ry="20" fill="#1B4332" fillOpacity="0.1" strokeWidth="1" />
            <ellipse cx="138" cy="86" rx="54" ry="22" fill="#1B4332" fillOpacity="0.12" strokeWidth="1" />
            <path d="M310 224 L 314 135" strokeWidth="2.4" stroke="#5C4A38" />
            <ellipse cx="312" cy="118" rx="42" ry="18" fill="#1B4332" fillOpacity="0.09" strokeWidth="1" />
          </g>
        )}

        {ergonomics.canopyType === 'zelkova' && (
          <g stroke="#1B4332" fill="none" strokeOpacity="0.5">
            <path d="M105 224 L 105 140 M105 155 L 72 116 M105 148 L 146 112" strokeWidth="2.4" stroke="#5C4A38" />
            <circle cx="112" cy="92" r="56" fill="#1B4332" fillOpacity="0.1" strokeWidth="1" />
            <circle cx="164" cy="102" r="40" fill="#1B4332" fillOpacity="0.08" strokeWidth="1" />
            <circle cx="66" cy="108" r="36" fill="#1B4332" fillOpacity="0.08" strokeWidth="1" />
          </g>
        )}

        {ergonomics.canopyType === 'willow' && (
          <g stroke="#1B4332" fill="none" strokeOpacity="0.55">
            <path d="M295 224 Q 285 160, 270 110" strokeWidth="2.8" stroke="#5C4A38" />
            <path d="M270 110 Q 225 135, 222 200" strokeWidth="1.1" />
            <path d="M270 110 Q 248 145, 246 210" strokeWidth="1.1" />
            <path d="M270 110 Q 272 145, 274 205" strokeWidth="1.1" />
            <path d="M270 110 Q 296 140, 298 198" strokeWidth="1.1" />
            <path d="M270 110 Q 320 135, 326 190" strokeWidth="1.1" />
            <path d="M20 250 Q 190 242, 390 252" stroke="#4D7C74" strokeWidth="1.2" strokeOpacity="0.5" />
          </g>
        )}

        {ergonomics.canopyType === 'cherry' && (
          <g stroke="#4A3F35" fill="none" strokeOpacity="0.55">
            <path d="M96 224 L 98 142 M98 158 L 148 124 M98 150 L 62 128" strokeWidth="2.6" />
            <ellipse cx="118" cy="106" rx="68" ry="32" fill="#9E6B6B" fillOpacity="0.14" stroke="#8C5858" strokeWidth="1" />
            <ellipse cx="290" cy="128" rx="52" ry="26" fill="#9E6B6B" fillOpacity="0.1" stroke="#8C5858" strokeWidth="0.9" />
          </g>
        )}

        {(ergonomics.canopyType === 'pergola' || ergonomics.canopyType === 'reed' || ergonomics.canopyType === 'open-sky') && (
          <g stroke="#1B4332" fill="none" strokeOpacity="0.45">
            <line x1="70" y1="88" x2="330" y2="88" strokeWidth="1.5" />
            <line x1="88" y1="88" x2="88" y2="224" strokeWidth="1.5" />
            <line x1="312" y1="88" x2="312" y2="224" strokeWidth="1.5" />
          </g>
        )}

        {/* Background Architectural Feature (Doldam wall or mountain ridge) */}
        {spot.id === 'jeongdong-doldam' && (
          <g stroke="#5A6058" strokeOpacity="0.4" fill="#D4CFC4" fillOpacity="0.45">
            <rect x="28" y="152" width="344" height="72" />
            <path d="M22 152 L 378 152 L 368 142 L 32 142 Z" fill="#6B7068" fillOpacity="0.4" />
            <line x1="28" y1="176" x2="372" y2="176" />
            <line x1="28" y1="200" x2="372" y2="200" />
          </g>
        )}

        {spot.id === 'seochon-suseongdong' && (
          <g stroke="#4A5248" strokeOpacity="0.45" fill="none">
            <path d="M18 224 Q 60 154, 130 175 Q 178 188, 224 148 Q 285 110, 365 184" strokeWidth="1.5" />
            <path d="M220 245 Q 275 236, 330 248" stroke="#4D7C74" strokeWidth="1.4" />
          </g>
        )}

        {/* Bench Elevation Silhouette (Front/3-4 Architectural Drawing) */}
        <g transform="translate(115, 170)">
          {/* Shadow */}
          <ellipse cx="85" cy="56" rx="84" ry="5" fill="#1A1D1A" fillOpacity="0.14" />

          {/* Legs / Plinth */}
          {ergonomics.materialType === 'teak-concrete' || ergonomics.materialType === 'stone' ? (
            <>
              <rect x="18" y="30" width="16" height="24" fill="#9A968D" stroke="#1A1D1A" strokeWidth="1.2" />
              <rect x="136" y="30" width="16" height="24" fill="#9A968D" stroke="#1A1D1A" strokeWidth="1.2" />
            </>
          ) : (
            <>
              <line x1="26" y1="32" x2="26" y2="54" stroke="#1A1D1A" strokeWidth="3" />
              <line x1="144" y1="32" x2="144" y2="54" stroke="#1A1D1A" strokeWidth="3" />
            </>
          )}

          {/* Backrest */}
          {ergonomics.hasBackrest && (
            <g>
              <line x1="24" y1="4" x2="24" y2="30" stroke="#1A1D1A" strokeWidth="2.2" />
              <line x1="146" y1="4" x2="146" y2="30" stroke="#1A1D1A" strokeWidth="2.2" />
              <rect x="12" y="5" width="146" height="6" fill="#7D5A3C" stroke="#1A1D1A" strokeWidth="1.1" />
              <rect x="12" y="14" width="146" height="6" fill="#8E6848" stroke="#1A1D1A" strokeWidth="1.1" />
            </g>
          )}

          {/* Seat Slats */}
          <rect x="10" y="26" width="150" height="7" fill="#9B7452" stroke="#1A1D1A" strokeWidth="1.2" />

          {/* Open Book resting on the bench */}
          <g transform="translate(106, 19)">
            <path d="M0 7 Q 9 2, 18 6 Q 27 2, 36 7 L 36 10 Q 27 6, 18 9 Q 9 6, 0 10 Z" fill="#FBF9F5" stroke="#1A1D1A" strokeWidth="1" />
            <line x1="18" y1="6" x2="18" y2="9" stroke="#1A1D1A" strokeWidth="0.9" />
          </g>
        </g>

        {/* Dimension Annotations */}
        <g className="font-mono" fill="#1A1D1A" fillOpacity="0.6" fontSize="9">
          <text x="20" y="28">PLATE {indexNumber} · ELEVATION</text>
          <text x="20" y="278">H {ergonomics.seatHeightCm}cm / D {ergonomics.seatDepthCm}cm / SHADE {ergonomics.shadeRatioPercent}%</text>
          <text x="380" y="278" textAnchor="end">{shortName}</text>
        </g>
      </svg>
    </div>
  );
}

export function BenchCardVisual({ spot, className = '' }: BenchCardVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (!spot.imagePath || imgError) {
    return <BenchArchitecturalPlate spot={spot} className={className} />;
  }

  return (
    <div className={`relative w-full h-full bg-[#EAE6DC] overflow-hidden ${className}`}>
      <img
        src={spot.imagePath}
        alt={`${spot.name} 현장 사진`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
    </div>
  );
}

export function BenchErgonomicsDiagram({ spot }: { spot: BenchSpot }) {
  const { ergonomics } = spot;
  const angle = ergonomics.backrestAngleDeg ?? 90;
  const tiltOffset = Math.max(0, (angle - 90) * 0.8);

  return (
    <div className="border border-[#DEDAD0] bg-[#F7F6F2] p-4">
      <div className="flex items-center justify-between text-xs text-[#5A6058] mb-3">
        <span className="font-medium text-[#1A1D1A]">벤치 물성·단면 실측 도해</span>
        <span className="font-mono tabular-nums">
          좌판고 {ergonomics.seatHeightCm}cm · 깊이 {ergonomics.seatDepthCm}cm
        </span>
      </div>

      <svg viewBox="0 0 360 155" className="w-full h-36" role="img" aria-label="벤치 인체공학 단면도">
        {/* Ground & grid */}
        <line x1="20" y1="130" x2="340" y2="130" stroke="#1A1D1A" strokeOpacity="0.3" strokeWidth="1" />
        {/* Canopy shade cone */}
        <path
          d="M 40 16 Q 130 5, 220 20 L 200 130 L 60 130 Z"
          fill="#1B4332"
          fillOpacity="0.06"
        />
        <text x="65" y="28" fontSize="9.5" fill="#1B4332" fontFamily="IBM Plex Mono, monospace">
          그늘 차폐율 {ergonomics.shadeRatioPercent}%
        </text>

        {/* Cross-section side view of bench */}
        {/* Seat base */}
        <line x1="115" y1="88" x2="115" y2="130" stroke="#1A1D1A" strokeWidth="2.5" />
        <line x1="180" y1="88" x2="180" y2="130" stroke="#1A1D1A" strokeWidth="2.5" />
        <rect x="108" y="82" width="80" height="7" fill="#8C6239" stroke="#1A1D1A" strokeWidth="1.2" />

        {/* Backrest if present */}
        {ergonomics.hasBackrest ? (
          <>
            <line
              x1="114"
              y1="84"
              x2={114 - tiltOffset}
              y2="38"
              stroke="#1A1D1A"
              strokeWidth="2.6"
            />
            <line
              x1={114 - tiltOffset - 2}
              y1="42"
              x2={114 - tiltOffset + 4}
              y2="68"
              stroke="#8C6239"
              strokeWidth="5"
            />
            <text
              x="76"
              y="56"
              fontSize="9"
              fill="#1A1D1A"
              fontFamily="IBM Plex Mono, monospace"
              textAnchor="end"
            >
              {angle}°
            </text>
          </>
        ) : (
          <text x="148" y="70" fontSize="9" fill="#5A6058" fontFamily="IBM Plex Sans KR, sans-serif" textAnchor="middle">
            평상/계단형 (자유 착석)
          </text>
        )}

        {/* Dimension lines */}
        <line x1="205" y1="85" x2="205" y2="130" stroke="#5A6058" strokeDasharray="2 2" strokeWidth="1" />
        <text x="212" y="111" fontSize="9" fill="#5A6058" fontFamily="IBM Plex Mono, monospace">
          {ergonomics.seatHeightCm}cm
        </text>

        <line x1="108" y1="142" x2="188" y2="142" stroke="#5A6058" strokeDasharray="2 2" strokeWidth="1" />
        <text x="148" y="152" fontSize="9" fill="#5A6058" fontFamily="IBM Plex Mono, monospace" textAnchor="middle">
          {ergonomics.seatDepthCm}cm
        </text>

        {/* Sightline arrow */}
        <line x1="230" y1="68" x2="322" y2="68" stroke="#1B4332" strokeWidth="1.2" />
        <polygon points="322,64 330,68 322,72" fill="#1B4332" />
        <text x="230" y="59" fontSize="9" fill="#1B4332" fontFamily="IBM Plex Sans KR, sans-serif">
          주요 시선 방향
        </text>
        <text x="230" y="83" fontSize="9" fill="#5A6058" fontFamily="IBM Plex Sans KR, sans-serif">
          {ergonomics.sightlineLabel.slice(0, 18)}
          {ergonomics.sightlineLabel.length > 18 ? '…' : ''}
        </text>
      </svg>

      <div className="mt-2 pt-2 border-t border-[#DEDAD0] text-xs text-[#5A6058] flex flex-wrap gap-x-4 gap-y-1">
        <span>재질: {ergonomics.materialLabel}</span>
        <span aria-hidden="true">·</span>
        <span>조망: {ergonomics.sightlineLabel}</span>
      </div>
    </div>
  );
}
