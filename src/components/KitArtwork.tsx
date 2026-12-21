import { useState } from 'react';
import { Shirt } from 'lucide-react';
import type { SvgKitVisual } from '../types.ts';
import { isSafeHttpUrl } from '../lib/pricing.ts';

interface KitArtworkProps {
  src?: string;
  alt: string;
  svgVisual?: SvgKitVisual;
  className?: string;
  objectFit?: 'cover' | 'contain';
}

function SvgJerseyRender({ visual }: { visual: SvgKitVisual }) {
  const { primaryColor, secondaryColor, accentColor, pattern, collarStyle, crestLabel } =
    visual;
  const clipId = `kit-${crestLabel.replace(/[^a-zA-Z0-9]/g, '')}-${primaryColor.slice(1)}`;

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#131614] p-6">
      <svg
        viewBox="0 0 280 280"
        className="h-full max-h-[260px] w-full drop-shadow-[0_18px_28px_rgba(0,0,0,0.55)]"
        role="img"
        aria-label={crestLabel}
      >
        <defs>
          <clipPath id={clipId}>
            <path d="M96 34 L52 54 L14 106 L52 132 L72 104 L72 246 Q140 256 208 246 L208 104 L228 132 L266 106 L228 54 L184 34 Q140 56 96 34 Z" />
          </clipPath>
          <linearGradient id={`${clipId}-shade`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#000" stopOpacity="0.28" />
            <stop offset="28%" stopColor="#fff" stopOpacity="0.08" />
            <stop offset="72%" stopColor="#000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.34" />
          </linearGradient>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          <rect x="0" y="0" width="280" height="280" fill={primaryColor} />

          {pattern === 'stripes' && (
            <>
              <rect x="66" y="20" width="22" height="245" fill={secondaryColor} />
              <rect x="108" y="20" width="22" height="245" fill={secondaryColor} />
              <rect x="150" y="20" width="22" height="245" fill={secondaryColor} />
              <rect x="192" y="20" width="22" height="245" fill={secondaryColor} />
            </>
          )}

          {pattern === 'hoops' && (
            <>
              <rect x="0" y="68" width="280" height="22" fill={secondaryColor} />
              <rect x="0" y="114" width="280" height="22" fill={secondaryColor} />
              <rect x="0" y="160" width="280" height="22" fill={secondaryColor} />
              <rect x="0" y="206" width="280" height="22" fill={secondaryColor} />
            </>
          )}

          {pattern === 'halves' && (
            <rect x="140" y="0" width="140" height="280" fill={secondaryColor} />
          )}

          {pattern === 'sash' && (
            <polygon points="48,30 98,30 228,255 178,255" fill={secondaryColor} />
          )}

          {pattern === 'chevron' && (
            <>
              <polygon points="56,92 140,148 224,92 224,124 140,180 56,124" fill={secondaryColor} />
              <polygon points="56,128 140,184 224,128 224,142 140,198 56,142" fill={accentColor} />
            </>
          )}

          {/* Sleeve cuffs */}
          <rect x="10" y="96" width="52" height="10" transform="rotate(34 36 101)" fill={accentColor} opacity="0.88" />
          <rect x="218" y="96" width="52" height="10" transform="rotate(-34 244 101)" fill={accentColor} opacity="0.88" />

          {/* Fabric shading overlay */}
          <rect x="0" y="0" width="280" height="280" fill={`url(#${clipId}-shade)`} />
        </g>

        {/* Collar */}
        {collarStyle === 'polo' ? (
          <>
            <path d="M96 34 Q140 62 184 34 L172 58 L140 78 L108 58 Z" fill={secondaryColor} />
            <path d="M96 34 L118 68 L140 58" fill="none" stroke={accentColor} strokeWidth="2.5" />
            <path d="M184 34 L162 68 L140 58" fill="none" stroke={accentColor} strokeWidth="2.5" />
          </>
        ) : collarStyle === 'vneck' ? (
          <path d="M98 34 L140 70 L182 34 L172 34 L140 58 L108 34 Z" fill={accentColor} />
        ) : (
          <path d="M98 35 Q140 66 182 35" fill="none" stroke={accentColor} strokeWidth="7" />
        )}

        {/* Crest badge */}
        <rect x="158" y="90" width="28" height="32" rx="6" fill={primaryColor} stroke={accentColor} strokeWidth="2" />
        <text
          x="172"
          y="109"
          textAnchor="middle"
          fill={accentColor}
          fontSize="7"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
        >
          {crestLabel.slice(0, 3)}
        </text>
        <text
          x="140"
          y="165"
          textAnchor="middle"
          fill={accentColor}
          fontSize="11"
          fontWeight="700"
          letterSpacing="2"
          opacity="0.9"
          fontFamily="Barlow Condensed, sans-serif"
        >
          {crestLabel}
        </text>
      </svg>
    </div>
  );
}

export function KitArtwork({
  src,
  alt,
  svgVisual,
  className = '',
  objectFit = 'cover',
}: KitArtworkProps) {
  const [errored, setErrored] = useState(false);

  if (src && isSafeHttpUrl(src) && !errored) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setErrored(true)}
        className={`h-full w-full ${objectFit === 'contain' ? 'object-contain' : 'object-cover'} ${className}`}
      />
    );
  }

  if (svgVisual) {
    return <SvgJerseyRender visual={svgVisual} />;
  }

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-[#131614] p-6 text-center text-[#9C9890] ${className}`}
    >
      <Shirt className="h-10 w-10 text-[#A8E6C1]/70" strokeWidth={1.5} />
      <span className="max-w-[160px] text-xs leading-snug text-[#9C9890]">{alt}</span>
    </div>
  );
}
