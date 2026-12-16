// ---------- Contenu (défini dans /content/modules/<id>) ----------
export interface ChapterMeta {
  id: string;
  number: string;
  title: string;
  summary: string;
  minutes: number;
  file: string;
}
export interface PartMeta {
  id: string;
  title: string;
  chapters: string[];
}
export interface ModuleMeta {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  emoji: string;
  color: string;
  level: string;
  estimatedHours: number;
  /** Classes destinataires, ex. ["IG3"], ["GRH1","GRH2"] ou ["IG3-ARI"] (spécialité). */
  cursus?: string[];
  /** Ancien format : année d'études d'IG (2 ou 3). Utilisé seulement si `cursus` est absent. */
  annee?: AnneeId;
  parts: PartMeta[];
  chapters: ChapterMeta[];
  features: { quiz?: boolean; blitz?: boolean; exams?: boolean; flashcards?: boolean };
  /** Date de publication (ISO), pour l'étiquette « Nouveau » pendant quelques semaines. */
  publishedAt?: string;
  /** Date de dernière mise à jour de contenu (ISO), pour l'étiquette « Mis à jour ». */
  updatedAt?: string;
}
export interface Question {
  id: string;
  chapter: string;
  difficulty: 1 | 2 | 3;
  q: string;
  options: string[];
  answer: number;
  explain: string;
}
export interface Flashcard {
  id: string;
  front: string;
  back: string;
  tag: string;
}
export interface ExamIndexItem {
  n: number;
  title: string;
  scenario: string;
  cas: string;
  durationMinutes: number;
  points: number;
}
export interface ExamQuestion {
  id: string;
  q: string;
  a: string;
  points: number;
}
export interface ExamPart {
  id: string;
  title: string;
  points: number;
  intro?: string;
  context?: string;
  questions: ExamQuestion[];
}
export interface Exam {
  n: number;
  title: string;
  durationMinutes: number;
  points: number;
  parts: ExamPart[];
}

// ---------- Formations (parcours coachés thématiques) ----------
/** Condition déclarative vérifiée après une commande, dans un atelier terminal (toutes doivent être vraies). */
export interface TerminalCheck {
  /** Expression régulière testée sur la dernière commande tapée (espaces normalisés). */
  commandPattern?: string;
  /** La dernière commande doit (ou ne doit pas) avoir produit une erreur. */
  mustError?: boolean;
  /** Répertoire courant attendu (chemin absolu). */
  cwd?: string;
  /** Un fichier/dossier doit exister à ce chemin. */
  filePresent?: string;
  /** Un fichier/dossier ne doit plus exister à ce chemin. */
  fileAbsent?: string;
  /** Contenu exact attendu (après trim) pour le fichier à ce chemin. */
  fileEquals?: { path: string; value: string };
  /** Le contenu du fichier à ce chemin doit contenir cette sous-chaîne. */
  fileContains?: { path: string; value: string };
  /** Mode (droits) exact attendu, en octal à 3 chiffres (ex. "600"). */
  fileMode?: { path: string; value: string };
}
export interface TerminalMission {
  /** Énoncé de la mission. */
  prompt: string;
  /** Indice optionnel, révélé après un échec. */
  hint?: string;
  /** Explication affichée une fois la mission réussie. */
  explain: string;
  check: TerminalCheck;
}
export type FormationStep =
  | { type: 'say'; text: string; mood?: string }
  | { type: 'code'; title?: string; lang?: string; sql: string; note?: string }
  | { type: 'choice'; q: string; options: string[]; answer: number; explain: string }
  | { type: 'prereq'; formation: string; moduleId?: string; why?: string }
  | { type: 'exercise'; q: string; table?: string; placeholder?: string; caseSensitive?: boolean; hints: string[]; accept: string[]; solution: string; explain: string }
  | { type: 'terminal'; intro?: string; missions: TerminalMission[] };
/** Renvoi vers une autre formation (par défaut du même module). */
export interface FormationRef {
  formation: string;
  moduleId?: string;
  /** Pourquoi elle est utile (une phrase) */
  why?: string;
}
export interface FormationLesson {
  id: string;
  title: string;
  emoji: string;
  minutes: number;
  steps: FormationStep[];
}
export interface Formation {
  id: string;
  /** Renseigné au chargement */
  moduleId: string;
  order?: number;
  title: string;
  tagline: string;
  emoji: string;
  color: string;
  level: string;
  minutes: number;
  /** Dialogue d'accueil (le nuage explique la formation) */
  pitch: string[];
  benefits: string[];
  /** Formations conseillées avant celle-ci */
  prerequisites?: FormationRef[];
  lessons: FormationLesson[];
  /** Date de publication (ISO), pour l'étiquette « Nouveau » pendant quelques semaines. */
  publishedAt?: string;
  /** Date de dernière mise à jour de contenu (ISO), pour l'étiquette « Mis à jour ». */
  updatedAt?: string;
}

import type { NetTopology } from './netsim';

// ---------- Quêtes (missions professionnelles, définies dans /content/modules/<id>/quests) ----------
export type QuestCell = string | number | null;
/** Critère d'acceptation évalué sur l'état de la base ou sur ce que l'étudiant a exécuté pendant l'étape. */
export type QuestCheck =
  | { t: 'table'; label: string; name: string; columns?: { name: string; type?: string; notNull?: boolean }[]; pk?: string[]; fks?: { cols: string[]; ref: string }[]; unique?: string[][]; checks?: number }
  | { t: 'query'; label: string; sql: string; scalar?: QuestCell; rows?: QuestCell[][]; ordered?: boolean; committed?: boolean }
  | { t: 'result'; label: string; rows: QuestCell[][]; ordered?: boolean }
  | { t: 'error'; label: string; code: string }
  | { t: 'ran'; label: string; pattern: string }
  | { t: 'autoid'; label: string; table: string; column?: string; sequence?: string }
  | { t: 'committed'; label: string };
export interface QuestStepBase {
  id: string;
  title: string;
  /** Consigne du ticket (Markdown léger : **gras**, `code`). */
  task: string;
  hints?: string[];
  /** Ce qu'il faut retenir une fois l'étape réussie. */
  explain: string;
}
export interface QuestSqlStep extends QuestStepBase { kind: 'sql'; checks: QuestCheck[]; solution: string }
export interface QuestPlsqlStep extends QuestStepBase {
  kind: 'plsql';
  template?: string;
  review: { label: string; pattern: string }[];
  solution: string;
}
export interface QuestChoiceStep extends QuestStepBase { kind: 'choice'; options: string[]; answer: number }
/** Critère évalué sur l'état du mini-terminal simulé (voir vshell.ts) ou sur les commandes tapées pendant l'étape. */
export type QuestShellCheck =
  | { t: 'cwd'; label: string; path: string }
  | { t: 'ran'; label: string; pattern: string; mustError?: boolean }
  | { t: 'filePresent'; label: string; path: string }
  | { t: 'fileAbsent'; label: string; path: string }
  | { t: 'fileEquals'; label: string; path: string; value: string }
  | { t: 'fileContains'; label: string; path: string; value: string }
  | { t: 'fileMode'; label: string; path: string; value: string }
  | { t: 'userExists'; label: string; name: string }
  | { t: 'userInGroup'; label: string; name: string; group: string }
  | { t: 'packageInstalled'; label: string; name: string }
  | { t: 'packageAbsent'; label: string; name: string }
  | { t: 'cronEmpty'; label: string }
  | { t: 'cronContains'; label: string; pattern: string };
export interface QuestShellStep extends QuestStepBase { kind: 'shell'; checks: QuestShellCheck[]; solution: string }
/** Critère évalué sur l'état du réseau simulé (voir netsim.ts) ou sur les commandes tapées pendant l'étape. */
export type QuestNetCheck =
  | { t: 'ping'; label: string; from: string; to: string; expect?: boolean }
  | { t: 'tcp'; label: string; from: string; to: string; port: number; expect: 'open' | 'closed' | 'filtered' }
  | { t: 'iface'; label: string; device: string; name: string; ip?: string; up?: boolean; desc?: string }
  | { t: 'hostip'; label: string; device: string; in?: string; gw?: string }
  | { t: 'vlan'; label: string; device: string; id: number; name?: string; ports?: string[]; absent?: boolean }
  | { t: 'port'; label: string; device: string; name: string; mode?: 'access' | 'trunk'; vlan?: number; allowed?: number[]; native?: number; up?: boolean }
  | { t: 'route'; label: string; device: string; prefix: string; code?: string; via?: string; absent?: boolean }
  | { t: 'ospf'; label: string; device: string; neighbors: number }
  | { t: 'cfg'; label: string; device: string; pattern: string; absent?: boolean }
  | { t: 'ran'; label: string; device?: string; pattern: string }
  | { t: 'nat'; label: string; device: string; min: number };
/** Étape de configuration d'équipements réels : consoles des équipements du réseau de la mission. */
export interface QuestCliStep extends QuestStepBase {
  kind: 'cli';
  /** Équipements dont la console est proposée (le premier est ouvert). */
  devices: string[];
  checks: QuestNetCheck[];
  solution: { device: string; lines: string[] }[];
}
/** Réponses à saisir à partir d'un document (trame en hexadécimal, journal, capture, tableau de calculs…). */
export interface QuestField {
  id: string;
  label: string;
  answer: string | number;
  /** Écritures équivalentes acceptées. */
  accept?: (string | number)[];
  unit?: string;
  /** Tolérance pour une réponse numérique. */
  tol?: number;
  placeholder?: string;
}
export type QuestArtifact =
  | { kind: 'hex'; title: string; hex: string; caption?: string }
  | { kind: 'text'; title: string; text: string }
  | { kind: 'table'; title: string; columns: string[]; rows: string[][] };
export interface QuestFieldsStep extends QuestStepBase { kind: 'fields'; artifact?: QuestArtifact[]; fields: QuestField[]; solution: string }
/** Fichier de configuration à écrire (Linux, services, conteneurs…), relu par le contrôle de code. */
export interface QuestConfigStep extends QuestStepBase {
  kind: 'config';
  filename: string;
  template?: string;
  review: { label: string; pattern: string }[];
  solution: string;
}
/** Scénario exécuté pour une étape « pseudo » : état de départ, entrées, et attentes sur les sorties/variables/retour. */
export interface PseudoTestCase {
  label: string;
  vars?: Record<string, number | string | boolean | (number | string)[]>;
  inputs?: (number | string)[];
  /** Expression d'appel évaluée après le programme principal (ex. « Factorielle(4) »). */
  call?: string;
  expectOutputs?: (number | string)[];
  expectVars?: Record<string, number | string | boolean>;
  expectResult?: number | string | boolean;
}
/** Pseudo-code réellement exécuté par un mini-interpréteur (voir lib/pseudo.ts), avec trace ligne par ligne. */
export interface QuestPseudoStep extends QuestStepBase {
  kind: 'pseudo';
  filename: string;
  template?: string;
  tests: PseudoTestCase[];
  solution: string;
}
/** Élément à classer dans une catégorie, pour une étape « tableau de bord » (associer agent/rôle, flux/stock…). */
export interface QuestMatchItem { id: string; label: string }
export interface QuestMatchCategory { id: string; label: string }
export interface QuestMatchStep extends QuestStepBase {
  kind: 'match';
  categories: QuestMatchCategory[];
  items: QuestMatchItem[];
  /** itemId -> categoryId */
  answer: Record<string, string>;
  solution: string;
}
export type QuestStep = QuestSqlStep | QuestPlsqlStep | QuestChoiceStep | QuestShellStep | QuestCliStep | QuestFieldsStep | QuestConfigStep | QuestPseudoStep | QuestMatchStep;
export type QuestPriority = 'Normale' | 'Haute' | 'Critique';
export interface Quest {
  id: string;
  /** Renseigné au chargement */
  moduleId: string;
  order?: number;
  title: string;
  /** Numéro de ticket fictif, ex. « DBA-2041 ». */
  ticket: string;
  priority: QuestPriority;
  client: string;
  minutes: number;
  level: string;
  /** Chapitres du cours à connaître. */
  chapters?: string[];
  /** Message court de l'apparition du contact (« j'ai besoin de toi pour une mission »). */
  teaser: string;
  /** Dialogue d'introduction du contact ; {user} est remplacé par le nom de l'étudiant. */
  dialogue: string[];
  /** Dernier message du contact quand la mission est réussie. */
  outro: string;
  /** Dossier de mission : paragraphes de mise en situation ({user} remplacé par le nom de l'étudiant). */
  context: string[];
  objectives: string[];
  /** Réseau simulé de la mission (équipements, liens, configurations de départ). */
  net?: NetTopology;
  /** Ordres SQL exécutés et validés à l'ouverture (environnement de départ). */
  setup?: string[];
  /** Ordres exécutés ensuite, sans COMMIT (transaction laissée ouverte par un collègue). */
  setupPending?: string[];
  /** Lignes de commandes shell rejouées à l'ouverture, pour personnaliser l'état du mini-terminal (étapes 'shell'). */
  setupShell?: string[];
  reference?: { title: string; sql: string }[];
  steps: QuestStep[];
  debrief: string[];
}

// ---------- Progression de l'utilisateur ----------
export type AttemptKind = 'qcm' | 'blitz' | 'review' | 'exam' | 'cards';

export interface Attempt {
  id: string;
  at: string; // ISO
  moduleId: string;
  kind: AttemptKind;
  label: string;
  score: number;
  max: number;
  xp: number;
}
export interface ReviewItem {
  box: number; // 1..5 (Leitner)
  due: string; // YYYY-MM-DD
  seen: number;
  /** Intervalle actuel en jours (absent sur les anciens éléments : déduit de `box`). */
  ivl?: number;
  /** Facilité propre à l'élément (1.3 = difficile … 3 = facile). */
  ease?: number;
  /** Nombre d'oublis (réponses ratées après un rappel). */
  lapses?: number;
}
export interface StudySprint {
  moduleId: string;
  startDate: string;
  endDate: string;
  timeZone: string;
  /** Chapters scheduled per local calendar date. */
  plan: Record<string, string[]>;
  status: 'active' | 'completed' | 'cancelled';
  createdAt: string;
  completedAt?: string;
  cancelledAt?: string;
}
export type FiliereId = 'ARI' | 'AIP';
/** Année d'études : 1, 2 ou 3. Les comptes et modules sans année sont en 3ᵉ année. */
export type AnneeId = 1 | 2 | 3;
export type ThemeId = 'ciel' | 'violet' | 'corail' | 'cyan' | 'emeraude' | 'ambre' | 'rose' | 'ardoise' | 'bordeaux';
export type BackendThemeId = ThemeId;

export interface UserState {
  v: 1;
  filiere: FiliereId | null;
  theme: BackendThemeId;
  xp: number;
  streak: number;
  bestStreak: number;
  lastActive: string | null;
  daily: { date: string; xp: number };
  dailyGoal: number;
  chaptersRead: Record<string, string[]>;
  /** Leçons de formation terminées, clé « moduleId:formationId » */
  formations: Record<string, string[]>;
  /** Quêtes terminées par module : { moduleId: [questId, …] } */
  quests?: Record<string, string[]>;
  /** Sprint de révision courant par matière, conservé dans la progression synchronisée. */
  studySprints: Record<string, StudySprint>;
  /** Modules masqués à la demande après un sprint terminé : moduleId -> date d'archivage. */
  archivedModules: Record<string, string>;
  attempts: Attempt[];
  badges: Record<string, string>;
  review: Record<string, ReviewItem>;
  chapterStats: Record<string, { answered: number; correct: number }>;
  examBest: Record<string, { score: number; max: number }>;
  counters: {
    quizzes: number;
    perfectQuizzes: number;
    blitzBest: number;
    maxCombo: number;
    cardsKnown: number;
    exams: number;
    formations: number;
    quests?: number;
  };
  /** Personnage de profil équipé (débloqué par palier d'XP, jamais « dépensée » — voir lib/characters.ts). */
  characterId?: string | null;
}

export interface XpLine {
  label: string;
  xp: number;
}
export interface Summary {
  xp: number;
  lines: XpLine[];
  levelUp: boolean;
  prevLevel: number;
  newLevel: number;
  newBadges: string[];
  score: number;
  max: number;
}
