/**
 * Personnages de profil : remplacent les initiales par défaut. Débloqués par palier d'XP totale — jamais
 * retirée, jamais « dépensée » (l'XP sert déjà au niveau, au classement et au score de la Battle : la
 * diminuer les fausserait). Doit rester synchronisé avec CHARACTERS côté backend (progressionService.js) :
 * même id, même seuil.
 */
export interface CharacterDef {
  id: string;
  name: string;
  tagline: string;
  xpRequired: number;
  /** Palette néon (corps, accent) utilisée par CharacterArt. */
  colors: [string, string];
  /** Forme du corps, pour varier visuellement sans dessiner 8 SVG entièrement différents. */
  shape: 'round' | 'hex' | 'diamond' | 'shield' | 'star' | 'spark' | 'crownhead' | 'nova';
}

export const CHARACTERS: CharacterDef[] = [
  { id: 'recrue', name: 'Recrue', tagline: 'Premiers pas sur le campus', xpRequired: 0, colors: ['#64748B', '#334155'], shape: 'round' },
  { id: 'eclaireur', name: 'Éclaireur', tagline: 'Curieux de tout', xpRequired: 160, colors: ['#22C55E', '#15803D'], shape: 'hex' },
  { id: 'artisan', name: 'Artisan', tagline: 'Les mains dans le code', xpRequired: 640, colors: ['#3B82F6', '#1D4ED8'], shape: 'diamond' },
  { id: 'strategeTech', name: 'Stratège', tagline: 'Toujours un coup d’avance', xpRequired: 1960, colors: ['#06B6D4', '#0E7490'], shape: 'shield' },
  { id: 'ingenieur', name: 'Ingénieur', tagline: 'Bâtisseur de systèmes', xpRequired: 4840, colors: ['#8B5CF6', '#6D28D9'], shape: 'star' },
  { id: 'architecte', name: 'Architecte', tagline: 'Vision d’ensemble', xpRequired: 9000, colors: ['#EC4899', '#BE185D'], shape: 'spark' },
  { id: 'maitre', name: 'Maître', tagline: 'Référence du campus', xpRequired: 14440, colors: ['#F59E0B', '#B45309'], shape: 'crownhead' },
  { id: 'legende', name: 'Légende', tagline: 'Au sommet du classement', xpRequired: 23040, colors: ['#F43F5E', '#FDE047'], shape: 'nova' },
];

/** Personnage de départ (palier 0 XP), affiché par défaut tant que l'utilisateur n'en a pas équipé un autre. */
export const DEFAULT_CHARACTER_ID = CHARACTERS[0].id;

export const characterById = (id?: string | null): CharacterDef | undefined =>
  CHARACTERS.find((c) => c.id === (id || DEFAULT_CHARACTER_ID));

export const isCharacterUnlocked = (xp: number, id: string): boolean => {
  const def = characterById(id);
  return !!def && xp >= def.xpRequired;
};

/** Le dernier personnage dont le palier est atteint (utilisé en repli si l'équipé n'est plus valide). */
export function bestUnlockedCharacter(xp: number): CharacterDef {
  let best = CHARACTERS[0];
  for (const c of CHARACTERS) if (xp >= c.xpRequired) best = c;
  return best;
}
