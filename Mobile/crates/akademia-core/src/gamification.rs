//! Règles du jeu : XP, niveaux, paliers, badges, mentions.
//!
//! Portage fidèle de `frontend/src/lib/gamification.ts`. Les formules, seuils
//! et libellés ne doivent pas changer : le web et le mobile partagent la même
//! progression.

use crate::types::{ModuleMeta, UserState};

// ---------- Niveaux ----------

/// Niveau dérivé de l'XP : `1 + floor(sqrt(xp / 40))`.
pub fn level_from_xp(xp: i64) -> i64 {
    1 + ((xp.max(0) as f64) / 40.0).sqrt().floor() as i64
}

/// XP nécessaire pour atteindre un niveau : `40 * (n - 1)²`.
pub fn xp_for_level(level: i64) -> i64 {
    40 * (level - 1) * (level - 1)
}

/// Progression à l'intérieur du niveau courant.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct LevelProgress {
    pub level: i64,
    pub current: i64,
    pub needed: i64,
    pub ratio: f64,
}

/// Détail de la progression de niveau pour un total d'XP.
pub fn level_progress(xp: i64) -> LevelProgress {
    let level = level_from_xp(xp);
    let floor = xp_for_level(level);
    let ceiling = xp_for_level(level + 1);
    let needed = ceiling - floor;
    LevelProgress {
        level,
        current: xp - floor,
        needed,
        ratio: if needed > 0 {
            (xp - floor) as f64 / needed as f64
        } else {
            0.0
        },
    }
}

// ---------- Paliers de puissance ----------

/// Palier de puissance, franchi à partir d'un niveau.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Tier {
    pub min: i64,
    pub name: &'static str,
    pub color: &'static str,
}

/// Les 8 paliers, dans l'ordre croissant.
pub const TIERS: [Tier; 8] = [
    Tier { min: 1, name: "Étincelle", color: "#F59E0B" },
    Tier { min: 3, name: "Pile", color: "#10B981" },
    Tier { min: 5, name: "Ampoule", color: "#EAB308" },
    Tier { min: 8, name: "Moteur", color: "#3B82F6" },
    Tier { min: 11, name: "Turbine", color: "#06B6D4" },
    Tier { min: 15, name: "Centrale", color: "#8B5CF6" },
    Tier { min: 20, name: "Fusion", color: "#EC4899" },
    Tier { min: 26, name: "Soleil", color: "#F97316" },
];

/// Palier atteint à ce niveau.
pub fn tier_for(level: i64) -> &'static Tier {
    TIERS
        .iter()
        .rev()
        .find(|tier| level >= tier.min)
        .unwrap_or(&TIERS[0])
}

/// Palier suivant, s'il existe.
pub fn next_tier(level: i64) -> Option<&'static Tier> {
    TIERS.iter().find(|tier| tier.min > level)
}

// ---------- Récompenses ----------

/// Barème d'XP, identique au web.
pub struct XP;

impl XP {
    pub const CHAPTER_READ: i64 = 25;
    pub const FORMATION_LESSON: i64 = 20;
    pub const FORMATION_DONE: i64 = 60;
    pub const QUEST_DONE: i64 = 90;
    pub const PERFECT_QUIZ: i64 = 30;
    /// ≥ 80 % de réussite.
    pub const GOOD_QUIZ: i64 = 15;
    pub const BADGE: i64 = 20;
    pub const CARD_KNOWN: i64 = 2;
    pub const CARD_CAP: i64 = 40;
    pub const DAILY_GOAL: i64 = 50;
    pub const DAILY_BONUS: i64 = 20;

    /// XP de base par bonne réponse, selon la difficulté (1 à 3).
    pub const fn base(difficulty: u8) -> i64 {
        match difficulty {
            2 => 15,
            3 => 20,
            _ => 10,
        }
    }
}

/// Multiplicateur de combo : `1 + min(combo - 1, 4) * 0.25` (×1 à ×2).
pub fn combo_multiplier(combo: i64) -> f64 {
    1.0 + ((combo - 1).clamp(0, 4) as f64) * 0.25
}

/// Bonus de rapidité : 3 XP sous 6 secondes.
pub fn speed_bonus(seconds: f64) -> i64 {
    if seconds < 6.0 {
        3
    } else {
        0
    }
}

/// Mention sur 20, par seuils de 2 points.
pub fn mention(score: f64, max: f64) -> &'static str {
    let ratio = if max > 0.0 { (score / max) * 20.0 } else { 0.0 };
    if ratio >= 16.0 {
        "Très bien"
    } else if ratio >= 14.0 {
        "Bien"
    } else if ratio >= 12.0 {
        "Assez bien"
    } else if ratio >= 10.0 {
        "Passable"
    } else {
        "À retravailler"
    }
}

// ---------- Badges ----------

/// Rareté d'un badge (pilote sa couleur d'affichage).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Rarity {
    Commun,
    Rare,
    Epique,
    Legendaire,
}

impl Rarity {
    pub const fn label(self) -> &'static str {
        match self {
            Rarity::Commun => "commun",
            Rarity::Rare => "rare",
            Rarity::Epique => "épique",
            Rarity::Legendaire => "légendaire",
        }
    }
}

/// Contexte nécessaire à l'évaluation des badges (liste des modules).
#[derive(Clone, Copy, Debug, Default)]
pub struct Ctx<'a> {
    pub modules: &'a [ModuleMeta],
}

/// Définition d'un badge.
pub struct BadgeDef {
    pub id: &'static str,
    pub name: &'static str,
    pub desc: &'static str,
    pub rarity: Rarity,
    pub check: fn(&UserState, &Ctx) -> bool,
    /// Progression affichée : `(courant, maximum)`.
    pub progress: Option<fn(&UserState, &Ctx) -> (i64, i64)>,
}

fn total_read(s: &UserState) -> i64 {
    s.total_chapters_read() as i64
}

fn best_exam_ratio(s: &UserState) -> f64 {
    s.exam_best
        .values()
        .map(|exam| if exam.max > 0.0 { exam.score / exam.max } else { 0.0 })
        .fold(0.0, f64::max)
}

fn prog(current: i64, max: i64) -> (i64, i64) {
    (current.min(max), max)
}

/// Les 28 badges, dans l'ordre du web.
pub const BADGES: [BadgeDef; 28] = [
    BadgeDef {
        id: "first-step",
        name: "Premier pas",
        desc: "Terminer une première activité.",
        rarity: Rarity::Commun,
        check: |s, _| !s.attempts.is_empty(),
        progress: None,
    },
    BadgeDef {
        id: "reader-1",
        name: "Curieux",
        desc: "Terminer la lecture d’un chapitre.",
        rarity: Rarity::Commun,
        check: |s, _| total_read(s) >= 1,
        progress: None,
    },
    BadgeDef {
        id: "reader-5",
        name: "Lecteur assidu",
        desc: "Terminer 5 chapitres.",
        rarity: Rarity::Rare,
        check: |s, _| total_read(s) >= 5,
        progress: Some(|s, _| prog(total_read(s), 5)),
    },
    BadgeDef {
        id: "reader-all",
        name: "Rat de bibliothèque",
        desc: "Terminer tous les chapitres d’un module.",
        rarity: Rarity::Epique,
        check: |s, c| {
            c.modules.iter().any(|m| {
                !m.chapters.is_empty()
                    && s.chapters_read.get(&m.id).map(Vec::len).unwrap_or(0) >= m.chapters.len()
            })
        },
        progress: None,
    },
    BadgeDef {
        id: "quiz-5",
        name: "Quizzeur",
        desc: "Terminer 5 QCM.",
        rarity: Rarity::Commun,
        check: |s, _| s.counters.quizzes >= 5,
        progress: Some(|s, _| prog(s.counters.quizzes, 5)),
    },
    BadgeDef {
        id: "quiz-25",
        name: "Accro au QCM",
        desc: "Terminer 25 QCM.",
        rarity: Rarity::Rare,
        check: |s, _| s.counters.quizzes >= 25,
        progress: Some(|s, _| prog(s.counters.quizzes, 25)),
    },
    BadgeDef {
        id: "perfect-1",
        name: "Sans faute",
        desc: "Réussir un QCM à 100 %.",
        rarity: Rarity::Rare,
        check: |s, _| s.counters.perfect_quizzes >= 1,
        progress: None,
    },
    BadgeDef {
        id: "perfect-5",
        name: "Perfectionniste",
        desc: "Réussir 5 QCM à 100 %.",
        rarity: Rarity::Epique,
        check: |s, _| s.counters.perfect_quizzes >= 5,
        progress: Some(|s, _| prog(s.counters.perfect_quizzes, 5)),
    },
    BadgeDef {
        id: "combo-5",
        name: "Combo x5",
        desc: "Enchaîner 5 bonnes réponses.",
        rarity: Rarity::Commun,
        check: |s, _| s.counters.max_combo >= 5,
        progress: Some(|s, _| prog(s.counters.max_combo, 5)),
    },
    BadgeDef {
        id: "combo-10",
        name: "Inarrêtable",
        desc: "Enchaîner 10 bonnes réponses.",
        rarity: Rarity::Rare,
        check: |s, _| s.counters.max_combo >= 10,
        progress: Some(|s, _| prog(s.counters.max_combo, 10)),
    },
    BadgeDef {
        id: "combo-20",
        name: "Surcharge",
        desc: "Enchaîner 20 bonnes réponses.",
        rarity: Rarity::Legendaire,
        check: |s, _| s.counters.max_combo >= 20,
        progress: Some(|s, _| prog(s.counters.max_combo, 20)),
    },
    BadgeDef {
        id: "blitz-10",
        name: "Éclair",
        desc: "10 bonnes réponses dans un défi éclair.",
        rarity: Rarity::Rare,
        check: |s, _| s.counters.blitz_best >= 10,
        progress: Some(|s, _| prog(s.counters.blitz_best, 10)),
    },
    BadgeDef {
        id: "blitz-20",
        name: "Foudre",
        desc: "20 bonnes réponses dans un défi éclair.",
        rarity: Rarity::Epique,
        check: |s, _| s.counters.blitz_best >= 20,
        progress: Some(|s, _| prog(s.counters.blitz_best, 20)),
    },
    BadgeDef {
        id: "exam-1",
        name: "Candidat",
        desc: "Terminer une épreuve complète.",
        rarity: Rarity::Commun,
        check: |s, _| s.counters.exams >= 1,
        progress: None,
    },
    BadgeDef {
        id: "exam-5",
        name: "Habitué des examens",
        desc: "Terminer 5 épreuves complètes.",
        rarity: Rarity::Rare,
        check: |s, _| s.counters.exams >= 5,
        progress: Some(|s, _| prog(s.counters.exams, 5)),
    },
    BadgeDef {
        id: "exam-14",
        name: "Mention Bien",
        desc: "Obtenir 14/20 ou plus à une épreuve.",
        rarity: Rarity::Rare,
        check: |s, _| best_exam_ratio(s) >= 0.7,
        progress: None,
    },
    BadgeDef {
        id: "exam-16",
        name: "Mention Très Bien",
        desc: "Obtenir 16/20 ou plus à une épreuve.",
        rarity: Rarity::Epique,
        check: |s, _| best_exam_ratio(s) >= 0.8,
        progress: None,
    },
    BadgeDef {
        id: "cards-50",
        name: "Mémoire d’éléphant",
        desc: "Retenir 50 cartes mémoire.",
        rarity: Rarity::Rare,
        check: |s, _| s.counters.cards_known >= 50,
        progress: Some(|s, _| prog(s.counters.cards_known, 50)),
    },
    BadgeDef {
        id: "streak-3",
        name: "Régulier",
        desc: "3 jours d’affilée.",
        rarity: Rarity::Commun,
        check: |s, _| s.best_streak >= 3,
        progress: Some(|s, _| prog(s.best_streak, 3)),
    },
    BadgeDef {
        id: "streak-7",
        name: "Semaine de feu",
        desc: "7 jours d’affilée.",
        rarity: Rarity::Rare,
        check: |s, _| s.best_streak >= 7,
        progress: Some(|s, _| prog(s.best_streak, 7)),
    },
    BadgeDef {
        id: "streak-30",
        name: "Légende du mois",
        desc: "30 jours d’affilée.",
        rarity: Rarity::Legendaire,
        check: |s, _| s.best_streak >= 30,
        progress: Some(|s, _| prog(s.best_streak, 30)),
    },
    BadgeDef {
        id: "formation-1",
        name: "Élève coaché",
        desc: "Terminer une formation complète.",
        rarity: Rarity::Rare,
        check: |s, _| s.counters.formations >= 1,
        progress: None,
    },
    BadgeDef {
        id: "formation-3",
        name: "Diplômé du coaching",
        desc: "Terminer 3 formations.",
        rarity: Rarity::Epique,
        check: |s, _| s.counters.formations >= 3,
        progress: Some(|s, _| prog(s.counters.formations, 3)),
    },
    BadgeDef {
        id: "quest-1",
        name: "Premier contact",
        desc: "Accomplir une première mission secrète.",
        rarity: Rarity::Rare,
        check: |s, _| s.counters.quests() >= 1,
        progress: None,
    },
    BadgeDef {
        id: "quest-3",
        name: "Agent de l’ombre",
        desc: "Accomplir 3 missions secrètes.",
        rarity: Rarity::Epique,
        check: |s, _| s.counters.quests() >= 3,
        progress: Some(|s, _| prog(s.counters.quests(), 3)),
    },
    BadgeDef {
        id: "level-5",
        name: "Ampoule allumée",
        desc: "Atteindre le niveau 5.",
        rarity: Rarity::Commun,
        check: |s, _| level_from_xp(s.xp) >= 5,
        progress: None,
    },
    BadgeDef {
        id: "level-10",
        name: "Moteur lancé",
        desc: "Atteindre le niveau 10.",
        rarity: Rarity::Rare,
        check: |s, _| level_from_xp(s.xp) >= 10,
        progress: None,
    },
    BadgeDef {
        id: "level-20",
        name: "Fusion nucléaire",
        desc: "Atteindre le niveau 20.",
        rarity: Rarity::Legendaire,
        check: |s, _| level_from_xp(s.xp) >= 20,
        progress: None,
    },
];

/// Badge par identifiant.
pub fn badge_by_id(id: &str) -> Option<&'static BadgeDef> {
    BADGES.iter().find(|badge| badge.id == id)
}

/// Badges nouvellement obtenus (dans l'ordre de [`BADGES`]).
pub fn evaluate_badges(s: &UserState, ctx: &Ctx) -> Vec<&'static str> {
    BADGES
        .iter()
        .filter(|badge| !s.badges.contains_key(badge.id) && (badge.check)(s, ctx))
        .map(|badge| badge.id)
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn levels_and_progress_match_the_web() {
        assert_eq!(level_from_xp(0), 1);
        assert_eq!(level_from_xp(39), 1);
        assert_eq!(level_from_xp(40), 2);
        assert_eq!(level_from_xp(160), 3);
        assert_eq!(level_from_xp(-10), 1);
        assert_eq!(xp_for_level(1), 0);
        assert_eq!(xp_for_level(3), 160);

        let p = level_progress(100);
        assert_eq!(p.level, 2);
        assert_eq!(p.current, 60);
        assert_eq!(p.needed, 120);
        assert!((p.ratio - 0.5).abs() < 1e-9);
    }

    #[test]
    fn tiers_step_at_the_right_levels() {
        assert_eq!(tier_for(1).name, "Étincelle");
        assert_eq!(tier_for(2).name, "Étincelle");
        assert_eq!(tier_for(3).name, "Pile");
        assert_eq!(tier_for(19).name, "Centrale");
        assert_eq!(tier_for(40).name, "Soleil");
        assert_eq!(next_tier(1).unwrap().name, "Pile");
        assert!(next_tier(26).is_none());
    }

    #[test]
    fn xp_rewards_and_multipliers() {
        assert_eq!(XP::base(1), 10);
        assert_eq!(XP::base(3), 20);
        assert_eq!(combo_multiplier(1), 1.0);
        assert_eq!(combo_multiplier(3), 1.5);
        assert_eq!(combo_multiplier(8), 2.0);
        assert_eq!(speed_bonus(5.9), 3);
        assert_eq!(speed_bonus(6.0), 0);
        assert_eq!(mention(16.0, 20.0), "Très bien");
        assert_eq!(mention(14.0, 20.0), "Bien");
        assert_eq!(mention(12.0, 20.0), "Assez bien");
        assert_eq!(mention(10.0, 20.0), "Passable");
        assert_eq!(mention(9.9, 20.0), "À retravailler");
        assert_eq!(mention(0.0, 0.0), "À retravailler");
    }

    #[test]
    fn badge_catalogue_is_complete_and_unique() {
        assert_eq!(BADGES.len(), 28);
        let mut ids: Vec<&str> = BADGES.iter().map(|b| b.id).collect();
        ids.sort_unstable();
        ids.dedup();
        assert_eq!(ids.len(), 28);
        assert_eq!(badge_by_id("reader-all").unwrap().name, "Rat de bibliothèque");
        assert!(badge_by_id("nope").is_none());
    }

    #[test]
    fn evaluates_badges_from_state() {
        let mut state = UserState::default();
        let ctx = Ctx::default();
        assert!(evaluate_badges(&state, &ctx).is_empty());

        state.counters.quizzes = 5;
        state.counters.max_combo = 5;
        state.best_streak = 3;
        state.xp = 1000;
        let ids = evaluate_badges(&state, &ctx);
        assert!(ids.contains(&"quiz-5"));
        assert!(ids.contains(&"combo-5"));
        assert!(ids.contains(&"streak-3"));
        assert!(ids.contains(&"level-5"));
        // `first-step` exige une tentative enregistrée
        assert!(!ids.contains(&"first-step"));

        // Un badge déjà obtenu n'est plus proposé
        state.badges.insert("quiz-5".into(), "2026-11-01".into());
        assert!(!evaluate_badges(&state, &ctx).contains(&"quiz-5"));
    }

    #[test]
    fn reader_all_requires_a_fully_read_module() {
        let mut state = UserState::default();
        let modules = vec![ModuleMeta {
            id: "linux-admin".into(),
            chapters: vec![Default::default(), Default::default()],
            ..Default::default()
        }];
        let ctx = Ctx { modules: &modules };
        state
            .chapters_read
            .insert("linux-admin".into(), vec!["c1".into()]);
        assert!(!evaluate_badges(&state, &ctx).contains(&"reader-all"));
        state
            .chapters_read
            .get_mut("linux-admin")
            .unwrap()
            .push("c2".into());
        assert!(evaluate_badges(&state, &ctx).contains(&"reader-all"));
    }

    #[test]
    fn exam_badges_use_the_best_ratio() {
        let mut state = UserState::default();
        let ctx = Ctx::default();
        state.exam_best.insert(
            "bdd-oracle:1".into(),
            crate::types::ExamBest { score: 14.0, max: 20.0 },
        );
        let ids = evaluate_badges(&state, &ctx);
        assert!(ids.contains(&"exam-14"));
        assert!(!ids.contains(&"exam-16"));
    }
}
