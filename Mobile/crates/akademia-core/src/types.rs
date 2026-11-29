//! Types du domaine, sérialisés avec les mêmes clés que le web (`camelCase`)
//! pour rester compatibles avec les états déjà persistés et l'API de progression.

use std::collections::HashMap;

use serde::{Deserialize, Serialize};

use crate::theme::Theme;

// ---------- Contenu ----------

/// Métadonnées d'un chapitre (`ChapterMeta`).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ChapterMeta {
    pub id: String,
    pub number: String,
    pub title: String,
    pub summary: String,
    pub minutes: u32,
    pub file: String,
}

/// Partie d'un module (`PartMeta`).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct PartMeta {
    pub id: String,
    pub title: String,
    pub chapters: Vec<String>,
}

/// Modules complémentaires activés sur un module.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ModuleFeatures {
    pub quiz: bool,
    pub blitz: bool,
    pub exams: bool,
    pub flashcards: bool,
}

/// Métadonnées d'un module (`ModuleMeta`).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ModuleMeta {
    pub id: String,
    pub title: String,
    pub subtitle: String,
    pub description: String,
    pub emoji: String,
    pub color: String,
    pub level: String,
    pub estimated_hours: f64,
    /// Classes destinataires, ex. `["IG3-ARI"]`.
    pub cursus: Option<Vec<String>>,
    /// Ancien format : année d'études d'IG (2 ou 3), si `cursus` est absent.
    pub annee: Option<u8>,
    pub parts: Vec<PartMeta>,
    pub chapters: Vec<ChapterMeta>,
    pub features: ModuleFeatures,
    pub published_at: Option<String>,
    pub updated_at: Option<String>,
}

impl ModuleMeta {
    /// Nombre de chapitres du module.
    pub fn chapter_count(&self) -> usize {
        self.chapters.len()
    }
}

/// Question de QCM (`Question`).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Question {
    pub id: String,
    pub chapter: String,
    /// 1 à 3.
    pub difficulty: u8,
    pub q: String,
    pub options: Vec<String>,
    pub answer: usize,
    pub explain: String,
}

/// Carte mémoire (`Flashcard`).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Flashcard {
    pub id: String,
    pub front: String,
    pub back: String,
    pub tag: String,
}

// ---------- Formations & quêtes (vue minimale pour la progression) ----------

/// Leçon d'une formation — les étapes arrivent avec le crate de contenu.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct FormationLesson {
    pub id: String,
    pub title: String,
    pub emoji: String,
    pub minutes: u32,
}

/// Formation (parcours coaché).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Formation {
    pub id: String,
    /// Renseigné au chargement.
    pub module_id: String,
    pub order: Option<u32>,
    pub title: String,
    pub tagline: String,
    pub emoji: String,
    pub color: String,
    pub level: String,
    pub minutes: u32,
    pub lessons: Vec<FormationLesson>,
}

/// Quête (mission professionnelle).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Quest {
    pub id: String,
    /// Renseigné au chargement.
    pub module_id: String,
    pub order: Option<u32>,
    pub title: String,
    pub ticket: String,
    pub priority: String,
    pub client: String,
    pub minutes: u32,
    pub level: String,
}

// ---------- Progression ----------

/// Spécialité de 3ᵉ année.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Serialize)]
#[serde(rename_all = "UPPERCASE")]
pub enum FiliereId {
    Ari,
    Aip,
}

/// Désérialisation tolérante à la casse (`"ari"`, `" ARI "`), comme le web.
impl<'de> Deserialize<'de> for FiliereId {
    fn deserialize<D: serde::Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let raw = String::deserialize(deserializer)?;
        FiliereId::parse(&raw).ok_or_else(|| {
            serde::de::Error::custom(format!("filière inconnue : {raw:?}"))
        })
    }
}

impl FiliereId {
    pub const fn as_str(self) -> &'static str {
        match self {
            FiliereId::Ari => "ARI",
            FiliereId::Aip => "AIP",
        }
    }

    /// `normalizeFiliere` du web : `null` si la valeur n'est ni ARI ni AIP.
    pub fn parse(value: &str) -> Option<FiliereId> {
        match value.trim().to_ascii_uppercase().as_str() {
            "ARI" => Some(FiliereId::Ari),
            "AIP" => Some(FiliereId::Aip),
            _ => None,
        }
    }
}

impl std::fmt::Display for FiliereId {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(self.as_str())
    }
}

/// Type de tentative.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum AttemptKind {
    Qcm,
    Blitz,
    Review,
    Exam,
    Cards,
}

/// Tentative enregistrée (`Attempt`).
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Attempt {
    pub id: String,
    /// Date ISO 8601.
    pub at: String,
    pub module_id: String,
    pub kind: AttemptKind,
    pub label: String,
    pub score: f64,
    pub max: f64,
    pub xp: i64,
}

/// Objectif du jour (`daily`).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Daily {
    pub date: String,
    pub xp: i64,
}

/// Élément de révision espacée (`ReviewItem`).
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReviewItem {
    /// Boîte Leitner 1..5 (nommée `box` en JSON).
    #[serde(rename = "box", default = "one")]
    pub box_: i64,
    pub due: String,
    #[serde(default)]
    pub seen: i64,
    #[serde(default)]
    pub ivl: Option<i64>,
    #[serde(default)]
    pub ease: Option<f64>,
    #[serde(default)]
    pub lapses: Option<i64>,
}

fn one() -> i64 {
    1
}

/// Statistiques par chapitre.
#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ChapterStat {
    pub answered: i64,
    pub correct: i64,
}

/// Meilleur score d'examen.
#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ExamBest {
    pub score: f64,
    pub max: f64,
}

/// Compteurs d'activité.
#[derive(Clone, Copy, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Counters {
    pub quizzes: i64,
    pub perfect_quizzes: i64,
    pub blitz_best: i64,
    pub max_combo: i64,
    pub cards_known: i64,
    pub exams: i64,
    pub formations: i64,
    /// Absent des anciens états.
    pub quests: Option<i64>,
}

impl Counters {
    pub fn quests(&self) -> i64 {
        self.quests.unwrap_or(0)
    }
}

/// État complet de l'utilisateur (`UserState`).
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct UserState {
    pub v: u32,
    pub filiere: Option<FiliereId>,
    pub theme: Theme,
    pub xp: i64,
    pub streak: i64,
    pub best_streak: i64,
    pub last_active: Option<String>,
    pub daily: Daily,
    pub daily_goal: i64,
    /// `moduleId -> chapitres lus`.
    pub chapters_read: HashMap<String, Vec<String>>,
    /// `"moduleId:formationId" -> leçons terminées`.
    pub formations: HashMap<String, Vec<String>>,
    /// `moduleId -> quêtes terminées`.
    pub quests: Option<HashMap<String, Vec<String>>>,
    pub attempts: Vec<Attempt>,
    /// `badgeId -> date ISO d'obtention`.
    pub badges: HashMap<String, String>,
    pub review: HashMap<String, ReviewItem>,
    pub chapter_stats: HashMap<String, ChapterStat>,
    pub exam_best: HashMap<String, ExamBest>,
    pub counters: Counters,
}

impl Default for UserState {
    fn default() -> Self {
        Self {
            v: 1,
            filiere: None,
            theme: Theme::Ciel,
            xp: 0,
            streak: 0,
            best_streak: 0,
            last_active: None,
            daily: Daily::default(),
            daily_goal: 50,
            chapters_read: HashMap::new(),
            formations: HashMap::new(),
            quests: None,
            attempts: Vec::new(),
            badges: HashMap::new(),
            review: HashMap::new(),
            chapter_stats: HashMap::new(),
            exam_best: HashMap::new(),
            counters: Counters::default(),
        }
    }
}

impl UserState {
    /// Quêtes terminées d'un module.
    pub fn quests_done(&self, module_id: &str) -> &[String] {
        self.quests
            .as_ref()
            .and_then(|map| map.get(module_id))
            .map(Vec::as_slice)
            .unwrap_or(&[])
    }

    /// Total de chapitres lus, tous modules confondus.
    pub fn total_chapters_read(&self) -> usize {
        self.chapters_read.values().map(Vec::len).sum()
    }
}

/// Ligne de gain d'XP dans le récapitulatif.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct XpLine {
    pub label: String,
    pub xp: i64,
}

/// Résumé d'une action (`Summary`).
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Summary {
    pub xp: i64,
    pub lines: Vec<XpLine>,
    pub level_up: bool,
    pub prev_level: i64,
    pub new_level: i64,
    pub new_badges: Vec<String>,
    pub score: f64,
    pub max: f64,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_legacy_state_without_new_fields() {
        let raw = r#"{
            "v": 1,
            "filiere": "ARI",
            "theme": "ciel",
            "xp": 320,
            "streak": 4,
            "bestStreak": 9,
            "lastActive": "2026-11-28",
            "daily": { "date": "2026-11-29", "xp": 30 },
            "dailyGoal": 50,
            "chaptersRead": { "bdd-oracle": ["c1", "c2"] },
            "formations": {},
            "attempts": [],
            "badges": { "first-step": "2026-11-01T10:00:00.000Z" },
            "review": { "bdd-oracle:q1": { "box": 3, "due": "2026-12-02", "seen": 2 } },
            "chapterStats": {},
            "examBest": {},
            "counters": { "quizzes": 3, "perfectQuizzes": 1, "blitzBest": 12, "maxCombo": 6, "cardsKnown": 10, "exams": 0, "formations": 0 }
        }"#;
        let state: UserState = serde_json::from_str(raw).unwrap();
        assert_eq!(state.xp, 320);
        assert_eq!(state.filiere, Some(FiliereId::Ari));
        assert_eq!(state.total_chapters_read(), 2);
        assert_eq!(state.counters.quests(), 0);
        assert_eq!(state.review["bdd-oracle:q1"].box_, 3);
    }

    #[test]
    fn round_trips_with_camel_case_keys() {
        let state = UserState::default();
        let json = serde_json::to_string(&state).unwrap();
        assert!(json.contains("\"bestStreak\""));
        assert!(json.contains("\"chapterStats\""));
        let back: UserState = serde_json::from_str(&json).unwrap();
        assert_eq!(back, state);
    }

    #[test]
    fn fills_missing_fields_with_defaults() {
        let state: UserState = serde_json::from_str("{}").unwrap();
        assert_eq!(state.v, 1);
        assert_eq!(state.theme, Theme::Ciel);
        assert_eq!(state.daily_goal, 50);
    }
}
