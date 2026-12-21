// Ícones de linha fina, desenhados à mão para manter o estilo consistente.
import { useState, type CSSProperties } from 'react'

const PATHS: Record<string, string> = {
  back: 'M15 18l-6-6 6-6',
  forward: 'M9 6l6 6-6 6',
  reload: 'M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5',
  stop: 'M6 6l12 12M18 6L6 18',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z',
  unlock: 'M7 11V8a5 5 0 0 1 9.6-2M6 11h12v9H6z',
  warn: 'M12 3l9 16H3zM12 10v4M12 17v.5',
  shield: 'M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z',
  min: 'M6 12h12',
  max: 'M6 6h12v12H6z',
  restore: 'M8 8h10v10H8zM6 16V6h10',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM20 20l-4-4',
  clock: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7v5l3 2',
  bookmark: 'M7 3h10v18l-5-4-5 4z',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  settings: 'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM19.4 13a7.6 7.6 0 0 0 0-2l2-1.5-2-3.5-2.4 1a7.5 7.5 0 0 0-1.7-1L15 3.5h-4l-.3 2.5a7.5 7.5 0 0 0-1.7 1l-2.4-1-2 3.5 2 1.5a7.6 7.6 0 0 0 0 2l-2 1.5 2 3.5 2.4-1a7.5 7.5 0 0 0 1.7 1l.3 2.5h4l.3-2.5a7.5 7.5 0 0 0 1.7-1l2.4 1 2-3.5z',
  swap: 'M7 7h12l-3-3M17 17H5l3 3',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  pin: 'M9 3h6l-1 6 3 3H7l3-3zM12 12v9',
  folder: 'M3 6h6l2 2h10v11H3z',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4',
  gauge: 'M4 16a8 8 0 1 1 16 0M12 16l4-5M4 20h16',
  chip: 'M8 8h8v8H8zM5 5h14v14H5zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3',
  tabs: 'M8 4h11a1 1 0 0 1 1 1v11M5 8h11v12H5z',
  mask: 'M3 9c3-2 6-2 9 0 3-2 6-2 9 0 0 5-3 8-6 8-1.5 0-2-1.5-3-1.5S10.5 17 9 17c-3 0-6-3-6-8zM7.5 11h2M14.5 11h2',
  globe: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  volume: 'M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12',
  mute: 'M4 9h4l5-4v14l-5-4H4zM17 9l5 5M22 9l-5 5',
  external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  pause: 'M8 5v14M16 5v14',
  play: 'M7 5l12 7-12 7z',
  dock: 'M4 6h16v9H4zM7 18h10M9 15v3M15 15v3M8 10h2M14 10h2',
  camera: 'M3 7h4l2-2h6l2 2h4v12H3zM12 10a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  mic: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  location: 'M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12zM12 7a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
  home: 'M4 11l8-7 8 7v9H4z',
  check: 'M5 12l5 5 9-10',
  more: 'M12 5.5v.01M12 12v.01M12 18.5v.01',
  zap: 'M13 3L5 13.5h6L10 21l8-10.5h-6z',
  palette: 'M12 3a9 9 0 0 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.3-1.2-1.8-1.2-3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.4 17 3 12 3zM7.5 11.5v.01M9.5 7.5v.01M14.5 7.5v.01M17 11v.01',
  sliders: 'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4',
  info: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 11v6M12 7.5v.01',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9.5v.01',
  zip: 'M6 3h8l4 4v14H6zM11 3v2M11 7v2M11 11v2M10 15h2v3h-2z',
  copy: 'M9 9h11v11H9zM5 15V4h11',
  user: 'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4 20c1.5-4 4.5-6 8-6s6.5 2 8 6'
}

export function Icon({ name, size = 18, stroke = 1.6, style, fill }: { name: string; size?: number; stroke?: number; style?: CSSProperties; fill?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      aria-hidden="true"
    >
      <path d={PATHS[name] ?? PATHS.globe} />
    </svg>
  )
}

/** Logotipo: anel com órbita inclinada. */
export function OrbitLogo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" className="orbit-logo">
      <circle cx="24" cy="24" r="14" stroke="var(--accent)" strokeWidth="4" />
      <ellipse cx="24" cy="24" rx="21" ry="8" transform="rotate(-35 24 24)" stroke="var(--accent)" strokeWidth="1.6" opacity="0.85" />
    </svg>
  )
}

/** Ondas luminosas de fundo das páginas internas (cor do acento). */
export function Waves() {
  return (
    <svg className="waves" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <filter id="wglow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <linearGradient id="wfade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0" />
          <stop offset="0.5" stopColor="var(--accent)" stopOpacity="0.9" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="wband" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.10" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d="M-40 330 C 220 300, 330 120, 520 -20 L -40 -20 Z" fill="url(#wband)" />
      <path d="M1050 940 C 1250 760, 1420 700, 1660 560 L 1660 940 Z" fill="url(#wband)" />
      <g fill="none" stroke="url(#wfade)">
        <path d="M-40 380 C 260 330, 380 140, 600 -20" strokeWidth="1" opacity="0.4" />
        <path d="M1150 940 C 1320 800, 1460 760, 1660 650" strokeWidth="1" opacity="0.4" />
        <path d="M-40 330 C 220 300, 330 120, 520 -20" strokeWidth="7" filter="url(#wglow)" opacity="0.55" />
        <path d="M-40 330 C 220 300, 330 120, 520 -20" strokeWidth="1.8" opacity="0.95" />
        <path d="M1050 940 C 1250 760, 1420 700, 1660 560" strokeWidth="7" filter="url(#wglow)" opacity="0.55" />
        <path d="M1050 940 C 1250 760, 1420 700, 1660 560" strokeWidth="1.8" opacity="0.95" />
        <path d="M980 -10 C 1100 80, 1180 60, 1290 -20" strokeWidth="1" opacity="0.45" />
      </g>
    </svg>
  )
}

/** Favicon do site, com uma letra como reserva. */
export function Favicon({ src, title, size = 18 }: { src?: string; title?: string; size?: number }) {
  const [failed, setFailed] = useState<string | null>(null)
  const letter = (title || '?').replace(/^https?:\/\/(www\.)?/, '').charAt(0).toUpperCase()
  if (src && failed !== src && /^(https?|data|orbita):/.test(src)) {
    return (
      <img
        src={src}
        width={size}
        height={size}
        style={{ borderRadius: 4, objectFit: 'contain', flex: 'none' }}
        onError={() => setFailed(src)}
        alt=""
      />
    )
  }
  return (
    <span
      style={{
        display: 'inline-grid',
        placeItems: 'center',
        width: size,
        height: size,
        borderRadius: 5,
        background: 'var(--accent-soft)',
        color: 'var(--accent)',
        fontSize: size * 0.6,
        fontWeight: 700,
        flex: 'none'
      }}
    >
      {letter}
    </span>
  )
}
