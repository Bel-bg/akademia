import React from 'react';
import { FiliereId } from '@/state/Theme';
import { cn } from '@/lib/utils';
import { characterById, CharacterDef } from '@/lib/characters';

export interface CustomAvatarProps {
  name?: string | null;
  filiere?: FiliereId | null;
  size?: number | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showBadge?: boolean;
  /** Personnage de profil équipé (remplace les initiales quand connu). */
  characterId?: string | null;
  /** Palier de badges (0 à 4) : ajoute étoile / anneau / aura / couronne autour du personnage. */
  badgeTier?: number;
}

export function getInitials(name?: string | null): string {
  if (!name || typeof name !== 'string') return 'AK';
  const clean = name.trim().replace(/[^\p{L}\p{N}\s_\-]/gu, '');
  const parts = clean.split(/[\s_\-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (parts.length === 1 && parts[0].length === 1) {
    return parts[0].toUpperCase();
  }
  return 'AK';
}

const SIZE_MAP = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 56,
  xl: 84,
};

// Un seul <path> (viewBox 64x64) par silhouette : assez pour distinguer les 8 personnages au premier coup
// d'œil sans dessiner 8 SVG entièrement différents à la main.
const SHAPE_PATHS: Record<CharacterDef['shape'], string> = {
  round: 'M32 4a28 28 0 1 1 0 56 28 28 0 0 1 0-56Z',
  hex: 'M32 3 58 18v28L32 61 6 46V18Z',
  diamond: 'M32 2 62 32 32 62 2 32Z',
  shield: 'M32 3 58 13v20c0 16-11 25-26 28C17 58 6 49 6 33V13Z',
  star: 'M32 2 40 23 63 23 45 37 52 59 32 46 12 59 19 37 1 23 24 23Z',
  spark: 'M32 1 38 26 63 32 38 38 32 63 26 38 1 32 26 26Z',
  crownhead: 'M32 4a28 28 0 1 1 0 56 28 28 0 0 1 0-56Z',
  nova: 'M32 2 37 20 54 10 46 27 63 30 46 37 54 54 37 44 32 62 27 44 10 54 18 37 1 30 18 27 10 10 27 20Z',
};

function CharacterArt({ character, pixelSize }: { character: CharacterDef; pixelSize: number }) {
  const [from, to] = character.colors;
  const gradId = `char-grad-${character.id}`;
  const isCrownhead = character.shape === 'crownhead';
  return (
    <svg viewBox="0 0 64 64" width={pixelSize} height={pixelSize} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={from} />
          <stop offset="100%" stopColor={to} />
        </linearGradient>
      </defs>
      <path d={SHAPE_PATHS[character.shape]} fill={`url(#${gradId})`} stroke="rgba(255,255,255,0.55)" strokeWidth={2} strokeLinejoin="round" />
      {isCrownhead && (
        <circle cx={32} cy={32} r={21} fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth={2} />
      )}
      {/* Petit visage : deux yeux, pour garder un côté « personnage » plutôt que logo abstrait. */}
      <circle cx={24} cy={30} r={3.4} fill="rgba(13,17,23,0.92)" />
      <circle cx={40} cy={30} r={3.4} fill="rgba(13,17,23,0.92)" />
      <path d="M24 40q8 6 16 0" stroke="rgba(13,17,23,0.75)" strokeWidth={2.4} fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function CustomAvatar({
  name,
  filiere,
  size = 'md',
  className,
  showBadge = false,
  characterId,
  badgeTier = 0,
}: CustomAvatarProps) {
  const pixelSize = typeof size === 'number' ? size : SIZE_MAP[size] || 40;
  const initials = getInitials(name);
  const isAip = filiere === 'AIP';
  const character = characterById(characterId);
  const tier = Math.max(0, Math.min(4, Math.round(badgeTier || 0)));

  // Palette par filière : AIP -> Violet (#7C3AED), ARI -> Bleu (#1D6FFF, par défaut). Repli quand aucun
  // personnage n'est encore équipé (comportement historique, inchangé).
  const bgGradient = isAip
    ? 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)'
    : 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)';

  const borderColor = isAip ? 'rgba(237, 233, 254, 0.9)' : 'rgba(219, 234, 254, 0.9)';
  const shadowColor = isAip ? '0 4px 12px rgba(124, 58, 237, 0.35)' : '0 4px 12px rgba(29, 111, 255, 0.35)';

  const fontSize = Math.max(10, Math.round(pixelSize * 0.42));
  const ringColor = character ? character.colors[0] : isAip ? '#C4B5FD' : '#93C5FD';

  return (
    <div
      className={cn('relative inline-flex flex-shrink-0 items-center justify-center select-none', className)}
      style={{ width: pixelSize, height: pixelSize }}
    >
      {/* Aura (palier épique+) : halo lumineux derrière le personnage, visible par tout le monde. */}
      {tier >= 3 && (
        <span
          className="absolute inset-[-18%] rounded-full"
          style={{
            background: `radial-gradient(circle, ${ringColor}66 0%, transparent 70%)`,
            filter: `blur(${Math.max(3, pixelSize * 0.12)}px)`,
          }}
          aria-hidden="true"
        />
      )}
      <div
        className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full font-display font-extrabold text-white transition-transform hover:scale-105"
        style={{
          background: character ? undefined : bgGradient,
          fontSize: `${fontSize}px`,
          border: `${Math.max(1.5, Math.round(pixelSize / 18))}px solid ${tier >= 2 ? ringColor : borderColor}`,
          boxShadow: tier >= 2 ? `0 0 ${Math.max(6, pixelSize * 0.2)}px ${ringColor}99, ${shadowColor}` : shadowColor,
          letterSpacing: '-0.02em',
        }}
        aria-label={name ? `Avatar de ${name}` : 'Avatar étudiant'}
      >
        {character ? <CharacterArt character={character} pixelSize={pixelSize} /> : <span>{initials}</span>}
      </div>

      {/* Couronne (palier légendaire) : au-dessus du cercle, visible par tout le monde. */}
      {tier >= 4 && (
        <svg
          viewBox="0 0 32 20"
          width={pixelSize * 0.62}
          height={pixelSize * 0.39}
          className="absolute left-1/2"
          style={{ top: -pixelSize * 0.22, transform: 'translateX(-50%)' }}
          aria-hidden="true"
        >
          <path
            d="M2 18 L2 8 L9 14 L16 4 L23 14 L30 8 L30 18 Z"
            fill="#FDE047"
            stroke="#B45309"
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
        </svg>
      )}

      {/* Étoile (palier commun+) : petit signe en bas du personnage, cumulatif avec les autres paliers. */}
      {tier >= 1 && (
        <svg
          viewBox="0 0 20 20"
          width={Math.max(10, pixelSize * 0.32)}
          height={Math.max(10, pixelSize * 0.32)}
          className="absolute bottom-[-2px] right-[-2px] drop-shadow-sm"
          aria-hidden="true"
        >
          <circle cx={10} cy={10} r={9.5} fill="white" stroke="rgba(0,0,0,0.08)" />
          <path d="M10 2 12.2 7.4 18 8 13.5 11.8 15 17.5 10 14.2 5 17.5 6.5 11.8 2 8 7.8 7.4Z" fill="#F59E0B" />
        </svg>
      )}
    </div>
  );
}
