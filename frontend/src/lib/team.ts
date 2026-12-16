// Personnage « Équipe Akademia » : la voix collective de ceux qui construisent la plateforme.
// Elle s'adresse aux étudiants avec chaleur, en les invitant à façonner Akademia avec nous.
// Même signature que les messages de modération et les annonces (« Un mot de l’équipe Akademia »).

export const TEAM = {
  name: 'Équipe Akademia',
  signature: '— Toute l’équipe Akademia',
  tagline: 'Les passionnés qui construisent Akademia, avec vous.',
} as const;

export type SuggestionCategory = 'idee' | 'amelioration' | 'souci' | 'autre';

export const SUGGESTION_CATEGORIES: { id: SuggestionCategory; emoji: string; label: string; hint: string }[] = [
  { id: 'idee', emoji: '💡', label: 'Une nouvelle idée', hint: 'Une fonction, un cours, un jeu qui manque' },
  { id: 'amelioration', emoji: '✨', label: 'Une amélioration', hint: 'Quelque chose qui pourrait être encore mieux' },
  { id: 'souci', emoji: '🛠️', label: 'Un souci à corriger', hint: 'Un bug, une erreur, un truc qui coince' },
  { id: 'autre', emoji: '💬', label: 'Autre chose', hint: 'Un mot gentil ou une question, on adore ça aussi' },
];

export const MIN_MESSAGE = 10;
export const MAX_MESSAGE = 1000;

// Messages du bandeau : chaleureux, courts, qui donnent envie de répondre. Ils tournent doucement.
export const BANNER_LINES = [
  'Akademia se construit avec vous. Une idée, un coup de cœur, une petite frustration ? Dites-le-nous, on lit tout.',
  'Quelle fonctionnalité aimeriez-vous voir arriver en premier ? Votre avis décide de ce qu’on construit ensuite.',
  'Vous êtes celles et ceux qui connaissent le mieux Akademia. Aidez-nous à la rendre meilleure, ça prend 30 secondes.',
  'Une seule suggestion de votre part peut changer la plateforme pour tous les étudiants. Pourquoi pas la vôtre ?',
] as const;

export const BANNER_THANKS = 'Merci, votre idée est bien arrivée chez nous ! En avez-vous une autre ? On adore ça.';
export const BANNER_CTA = 'Proposer une idée';
export const BANNER_CTA_SHORT = 'Proposer';

export function modalIntro(username?: string | null): string {
  const hello = username ? `Bonjour ${username}, ici l’équipe Akademia.` : 'Bonjour, ici l’équipe Akademia.';
  return `${hello} Chaque jour, on lit vos messages avec attention, et beaucoup de ce que vous aimez aujourd’hui est né d’une idée d’étudiant. Une fonction qui manque, un détail qui vous agace, un cours à ajouter ? Écrivez-le, même en deux lignes : ça compte vraiment pour nous.`;
}

export function thanksMessage(username?: string | null): string {
  return `Merci${username ? ` ${username}` : ''} ! Votre message est bien arrivé chez nous. On va le lire avec attention, et si votre idée fait avancer Akademia, vous en entendrez parler.`;
}
