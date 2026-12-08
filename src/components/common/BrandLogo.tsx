import React from 'react';

interface BrandLogoProps {
  variant?: 'lockup' | 'mark';
  size?: 'sm' | 'md' | 'lg';
  tone?: 'auto' | 'light' | 'dark';
  className?: string;
}

const CREST_DIMENSIONS: Record<'sm' | 'md' | 'lg', { width: number; height: number }> = {
  sm: { width: 52, height: 28 },
  md: { width: 64, height: 34 },
  lg: { width: 88, height: 48 },
};

const WORDMARK_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'text-[14px] tracking-[0.13em]',
  md: 'text-[16px] tracking-[0.14em]',
  lg: 'text-[22px] tracking-[0.15em]',
};

export function BrandCrest({
  size = 34,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const height = size;
  const width = Math.round((size * 80) / 42);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 80 42"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Top Ember Apex Crown */}
      <path
        d="M36.2 3.8L40 0.8L43.8 3.8L40 2.7L36.2 3.8Z"
        fill="var(--accent-ember, #ff5722)"
      />

      {/* Left Dihedral Aero Wings */}
      <path d="M2 10.5H26.4L27.5 14.7H8.4L2 10.5Z" fill="currentColor" />
      <path d="M10.4 17.4H27.6L28.5 21.2H15.8L10.4 17.4Z" fill="currentColor" />

      {/* Right Dihedral Aero Wings */}
      <path d="M78 10.5H53.6L52.5 14.7H71.6L78 10.5Z" fill="currentColor" />
      <path d="M69.6 17.4H52.4L51.5 21.2H64.2L69.6 17.4Z" fill="currentColor" />

      {/* Sculpted GT Crest Frame (hollow recessed bezel) */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M30.4 6.5C36 4.6 44 4.6 49.6 6.5L52 12.2L49.6 25.8C48.4 31 44.2 35.2 40 38.6C35.8 35.2 31.6 31 30.4 25.8L28 12.2L30.4 6.5ZM32.4 8.7C36.8 7.2 43.2 7.2 47.6 8.7L49.4 13L47.3 25C46.3 29.2 43 32.5 40 35.2C37 32.5 33.7 29.2 32.7 25L30.6 13L32.4 8.7Z"
        fill="currentColor"
      />

      {/* Sculpted Aerodynamic S-Monogram */}
      <path
        d="M46.4 11H37.8C34.8 11 33.4 12.4 33.4 14.5C33.4 16.5 34.8 17.6 37.8 18.2L41.6 18.9C43.1 19.2 43.6 19.7 43.6 20.6C43.6 21.5 42.7 22.1 41 22.1H35.4L34 24.8H41.6C44.8 24.8 46.6 23.2 46.6 20.8C46.6 18.5 45.1 17.2 42 16.6L38.3 15.9C36.9 15.6 36.4 15.1 36.4 14.4C36.4 13.7 37.1 13.3 38.4 13.3H44.9L46.4 11Z"
        fill="currentColor"
      />

      {/* Keel Ember Apex Chevron */}
      <path
        d="M35.2 26.8L40 30.2L44.8 26.8L43.2 30.7L40 33.2L36.8 30.7L35.2 26.8Z"
        fill="var(--accent-ember, #ff5722)"
      />
    </svg>
  );
}

export function BrandLogo({
  variant = 'lockup',
  size = 'sm',
  tone = 'auto',
  className = '',
}: BrandLogoProps) {
  const toneClass =
    tone === 'dark'
      ? 'text-white'
      : tone === 'light'
      ? 'text-[#0d0e10]'
      : 'text-ink';

  const dims = CREST_DIMENSIONS[size];

  if (variant === 'mark') {
    return (
      <span className={`inline-flex items-center justify-center shrink-0 ${toneClass} ${className}`}>
        <BrandCrest size={dims.height} />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-3 shrink-0 whitespace-nowrap select-none ${toneClass} ${className}`}
    >
      <BrandCrest size={dims.height} />
      <span
        className={`font-editorial font-bold leading-none ${WORDMARK_CLASSES[size]}`}
      >
        SUPERCARS
        <span className="text-ember">.</span>
        <span className="font-semibold opacity-90">NG</span>
      </span>
    </span>
  );
}

export function getOfficialLogoSvg(mode: 'lockup' | 'crest', theme: 'dark' | 'light'): string {
  const ink = theme === 'dark' ? '#FFFFFF' : '#0D0E10';
  const bg = theme === 'dark' ? '#0A0A0B' : '#FFFFFF';
  const ember = theme === 'dark' ? '#FF5722' : '#F4511E';

  if (mode === 'crest') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="336" viewBox="0 0 80 42" fill="none">
  <rect width="80" height="42" rx="4" fill="${bg}"/>
  <path d="M36.2 3.8L40 0.8L43.8 3.8L40 2.7L36.2 3.8Z" fill="${ember}"/>
  <path d="M2 10.5H26.4L27.5 14.7H8.4L2 10.5Z" fill="${ink}"/>
  <path d="M10.4 17.4H27.6L28.5 21.2H15.8L10.4 17.4Z" fill="${ink}"/>
  <path d="M78 10.5H53.6L52.5 14.7H71.6L78 10.5Z" fill="${ink}"/>
  <path d="M69.6 17.4H52.4L51.5 21.2H64.2L69.6 17.4Z" fill="${ink}"/>
  <path fill-rule="evenodd" clip-rule="evenodd" d="M30.4 6.5C36 4.6 44 4.6 49.6 6.5L52 12.2L49.6 25.8C48.4 31 44.2 35.2 40 38.6C35.8 35.2 31.6 31 30.4 25.8L28 12.2L30.4 6.5ZM32.4 8.7C36.8 7.2 43.2 7.2 47.6 8.7L49.4 13L47.3 25C46.3 29.2 43 32.5 40 35.2C37 32.5 33.7 29.2 32.7 25L30.6 13L32.4 8.7Z" fill="${ink}"/>
  <path d="M46.4 11H37.8C34.8 11 33.4 12.4 33.4 14.5C33.4 16.5 34.8 17.6 37.8 18.2L41.6 18.9C43.1 19.2 43.6 19.7 43.6 20.6C43.6 21.5 42.7 22.1 41 22.1H35.4L34 24.8H41.6C44.8 24.8 46.6 23.2 46.6 20.8C46.6 18.5 45.1 17.2 42 16.6L38.3 15.9C36.9 15.6 36.4 15.1 36.4 14.4C36.4 13.7 37.1 13.3 38.4 13.3H44.9L46.4 11Z" fill="${ink}"/>
  <path d="M35.2 26.8L40 30.2L44.8 26.8L43.2 30.7L40 33.2L36.8 30.7L35.2 26.8Z" fill="${ember}"/>
</svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="240" viewBox="0 0 360 80" fill="none">
  <rect width="360" height="80" rx="4" fill="${bg}"/>
  <g transform="translate(20, 17)">
    <path d="M36.2 3.8L40 0.8L43.8 3.8L40 2.7L36.2 3.8Z" fill="${ember}"/>
    <path d="M2 10.5H26.4L27.5 14.7H8.4L2 10.5Z" fill="${ink}"/>
    <path d="M10.4 17.4H27.6L28.5 21.2H15.8L10.4 17.4Z" fill="${ink}"/>
    <path d="M78 10.5H53.6L52.5 14.7H71.6L78 10.5Z" fill="${ink}"/>
    <path d="M69.6 17.4H52.4L51.5 21.2H64.2L69.6 17.4Z" fill="${ink}"/>
    <path fill-rule="evenodd" clip-rule="evenodd" d="M30.4 6.5C36 4.6 44 4.6 49.6 6.5L52 12.2L49.6 25.8C48.4 31 44.2 35.2 40 38.6C35.8 35.2 31.6 31 30.4 25.8L28 12.2L30.4 6.5ZM32.4 8.7C36.8 7.2 43.2 7.2 47.6 8.7L49.4 13L47.3 25C46.3 29.2 43 32.5 40 35.2C37 32.5 33.7 29.2 32.7 25L30.6 13L32.4 8.7Z" fill="${ink}"/>
    <path d="M46.4 11H37.8C34.8 11 33.4 12.4 33.4 14.5C33.4 16.5 34.8 17.6 37.8 18.2L41.6 18.9C43.1 19.2 43.6 19.7 43.6 20.6C43.6 21.5 42.7 22.1 41 22.1H35.4L34 24.8H41.6C44.8 24.8 46.6 23.2 46.6 20.8C46.6 18.5 45.1 17.2 42 16.6L38.3 15.9C36.9 15.6 36.4 15.1 36.4 14.4C36.4 13.7 37.1 13.3 38.4 13.3H44.9L46.4 11Z" fill="${ink}"/>
    <path d="M35.2 26.8L40 30.2L44.8 26.8L43.2 30.7L40 33.2L36.8 30.7L35.2 26.8Z" fill="${ember}"/>
  </g>
  <text x="114" y="48" fill="${ink}" font-family="Archivo, Inter, Arial, sans-serif" font-size="22" font-weight="700" letter-spacing="3">SUPERCARS<tspan fill="${ember}">.</tspan>NG</text>
</svg>`;
}
