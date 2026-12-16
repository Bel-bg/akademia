import { cn } from '@/lib/utils';

export interface TeamAvatarProps {
  size?: number;
  /** Fond blanc cerclé : pour l'utiliser sur un bandeau coloré. */
  ringed?: boolean;
  className?: string;
}

/**
 * Avatar de l'« Équipe Akademia » : trois visages souriants réunis, un petit cœur au-dessus.
 * Vectoriel, il reprend les couleurs du thème actif (aucune image à charger).
 */
export function TeamAvatar({ size = 40, ringed = false, className }: TeamAvatarProps) {
  const face = (cx: number, cy: number, fill: string) => (
    <g>
      <circle cx={cx} cy={cy} r="10" fill={fill} stroke="rgb(var(--ink))" strokeWidth="1.6" />
      <circle cx={cx - 3.4} cy={cy - 1.6} r="1.3" fill="rgb(var(--ink))" />
      <circle cx={cx + 3.4} cy={cy - 1.6} r="1.3" fill="rgb(var(--ink))" />
      <path d={`M${cx - 3.8} ${cy + 2.4} Q${cx} ${cy + 6.2} ${cx + 3.8} ${cy + 2.4}`} fill="none" stroke="rgb(var(--ink))" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
  return (
    <span
      role="img"
      aria-label="Équipe Akademia"
      className={cn('inline-grid shrink-0 place-items-center rounded-full', ringed && 'bg-white shadow-card ring-2 ring-white/80', className)}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false">
        <circle cx="32" cy="32" r="31" fill="rgb(var(--brand-light))" opacity="0.28" />
        {face(20, 41, 'rgb(var(--brand-light))')}
        {face(44, 41, 'rgb(var(--accent))')}
        {face(32, 26, 'rgb(var(--gold))')}
        <path
          d="M32 12.5c-1.5-2.6-5.6-2-5.6 1.2 0 2.3 3.2 4.1 5.6 5.9 2.4-1.8 5.6-3.6 5.6-5.9 0-3.2-4.1-3.8-5.6-1.2z"
          fill="rgb(var(--bad))"
          transform="translate(0 -4) scale(1)"
        />
      </svg>
    </span>
  );
}
