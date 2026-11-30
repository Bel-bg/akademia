//! Contenu pédagogique embarqué.
//!
//! `frontend/content` reste la source de vérité : le `build.rs` génère un
//! registre de tous les fichiers (chapitres Markdown, QCM, cartes, examens,
//! formations, quêtes) inclus à la compilation via `include_str!`. Rien n'est
//! copié dans le dépôt, et l'application fonctionne entièrement hors ligne.
//!
//! Le contenu est analysé paresseusement (`OnceLock`), une seule fois par
//! module : démarrer l'application ne coûte pas l'analyse des 400 fichiers.

use std::collections::HashMap;
use std::sync::OnceLock;

use akademia_core::types::{
    ChapterMeta, Flashcard, Formation, FormationLesson, ModuleMeta, Question, Quest,
};
use serde::{Deserialize, Serialize};
use serde_json::Value;

pub mod steps;

pub use steps::{
    CliBlock, FormationStep, NetCheck, PortMode, QuestArtifact, QuestCell, QuestField, QuestStep,
    Review, ShellCheck, SqlCheck, TcpExpect, TerminalCheck, TerminalMission,
};

mod registry {
    use super::*;
    include!(concat!(env!("OUT_DIR"), "/registry.rs"));
}

pub use registry::MODULES;

/// Nombre minimal de modules attendus dans `frontend/content/modules`.
///
/// Sert de garde-fou (un registre vide ou tronqué), pas de total figé :
/// ajouter un module ne doit jamais casser les tests.
pub const EXPECTED_MODULES: usize = 10;

/// Fichiers statiques d'un module, générés par le `build.rs`.
pub struct ModuleAssets {
    pub id: &'static str,
    pub meta: &'static str,
    pub chapters: &'static [(&'static str, &'static str)],
    pub quiz: Option<&'static str>,
    pub flashcards: Option<&'static str>,
    pub exam_index: Option<&'static str>,
    pub formations: &'static [(&'static str, &'static str)],
    pub quests: &'static [(&'static str, &'static str)],
    /// `(numéro, JSON)` des sujets d'examen.
    pub exams: &'static [(u32, &'static str)],
}

/// Module pédagogique et son contenu analysé à la demande.
pub struct Module {
    pub assets: ModuleAssets,
    meta_parsed: OnceLock<ModuleMeta>,
    quiz_parsed: OnceLock<Vec<Question>>,
    cards_parsed: OnceLock<Vec<Flashcard>>,
    exam_index_parsed: OnceLock<Vec<ExamIndexItem>>,
    exams_parsed: OnceLock<Vec<Exam>>,
    formations_parsed: OnceLock<Vec<FormationFull>>,
    quests_parsed: OnceLock<Vec<QuestFull>>,
}

impl Module {
    /// Identifiant du module (`bdd-oracle`, `linux-admin`…).
    pub fn id(&self) -> &'static str {
        self.assets.id
    }

    /// Métadonnées du module (`module.json`).
    pub fn meta(&self) -> &ModuleMeta {
        self.meta_parsed.get_or_init(|| {
            parse_or_default(self.assets.meta, "module.json", self.id())
        })
    }

    /// Chapitres dans l'ordre du programme.
    pub fn chapters(&self) -> &[ChapterMeta] {
        &self.meta().chapters
    }

    /// Texte Markdown d'un chapitre, par nom de fichier.
    pub fn chapter_text(&self, file: &str) -> Option<&'static str> {
        self.assets
            .chapters
            .iter()
            .find(|(name, _)| *name == file)
            .map(|(_, text)| *text)
    }

    /// Texte Markdown d'un chapitre, par identifiant de chapitre.
    pub fn chapter_content(&self, chapter_id: &str) -> Option<&'static str> {
        let chapter = self.chapters().iter().find(|item| item.id == chapter_id)?;
        self.chapter_text(&chapter.file)
    }

    /// Questions de QCM du module.
    pub fn quiz(&self) -> &[Question] {
        self.quiz_parsed
            .get_or_init(|| parse_list(self.assets.quiz, "quiz.json", self.id()))
    }

    /// Cartes mémoire du module.
    pub fn cards(&self) -> &[Flashcard] {
        self.cards_parsed
            .get_or_init(|| parse_list(self.assets.flashcards, "flashcards.json", self.id()))
    }

    /// Sommaire des épreuves écrites.
    pub fn exam_index(&self) -> &[ExamIndexItem] {
        self.exam_index_parsed.get_or_init(|| {
            parse_list(self.assets.exam_index, "exams-index.json", self.id())
        })
    }

    /// Sujet d'examen par numéro.
    pub fn exam(&self, n: u32) -> Option<&Exam> {
        self.exams()
            .iter()
            .find(|exam| exam.n == n)
    }

    /// Tous les sujets d'examen, triés par numéro.
    pub fn exams(&self) -> &[Exam] {
        self.exams_parsed.get_or_init(|| {
            let mut exams: Vec<Exam> = self
                .assets
                .exams
                .iter()
                .map(|(n, json)| {
                    let mut exam: Exam = parse_or_default(json, "examen", self.id());
                    exam.n = *n;
                    exam
                })
                .collect();
            exams.sort_by_key(|exam| exam.n);
            exams
        })
    }

    /// Formations coachées, triées par `order`.
    pub fn formations(&self) -> &[FormationFull] {
        self.formations_parsed.get_or_init(|| {
            let mut list: Vec<FormationFull> = self
                .assets
                .formations
                .iter()
                .map(|(_, json)| {
                    let mut formation: FormationFull =
                        parse_or_default(json, "formation", self.id());
                    formation.module_id = self.id().to_string();
                    formation
                })
                .collect();
            list.sort_by_key(|formation| (formation.order.unwrap_or(99), formation.id.clone()));
            list
        })
    }

    /// Formation par identifiant.
    pub fn formation(&self, id: &str) -> Option<&FormationFull> {
        self.formations()
            .iter()
            .find(|formation| formation.id == id)
    }

    /// Quêtes (missions professionnelles), triées par `order`.
    pub fn quests(&self) -> &[QuestFull] {
        self.quests_parsed.get_or_init(|| {
            let mut list: Vec<QuestFull> = self
                .assets
                .quests
                .iter()
                .map(|(_, json)| {
                    let mut quest: QuestFull = parse_or_default(json, "quête", self.id());
                    quest.module_id = self.id().to_string();
                    quest
                })
                .collect();
            list.sort_by_key(|quest| (quest.order.unwrap_or(99), quest.id.clone()));
            list
        })
    }

    /// Quête par identifiant.
    pub fn quest(&self, id: &str) -> Option<&QuestFull> {
        self.quests().iter().find(|quest| quest.id == id)
    }
}

/// Tous les modules, triés par titre (ordre d'affichage du site).
pub fn modules() -> Vec<&'static Module> {
    let mut list: Vec<&'static Module> = MODULES.to_vec();
    list.sort_by(|a, b| a.meta().title.to_lowercase().cmp(&b.meta().title.to_lowercase()));
    list
}

/// Module par identifiant.
pub fn module(id: &str) -> Option<&'static Module> {
    MODULES.iter().copied().find(|module| module.id() == id)
}

/// Nombre total de chapitres, tous modules confondus.
pub fn total_chapters() -> usize {
    MODULES
        .iter()
        .map(|module| module.chapters().len())
        .sum()
}

// ---------- Types de contenu détaillés ----------

/// Élément du sommaire des examens (`exams-index.json`).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ExamIndexItem {
    pub n: u32,
    pub title: String,
    pub scenario: String,
    pub cas: String,
    pub duration_minutes: u32,
    pub points: f64,
}

/// Question rédigée d'un examen.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ExamQuestion {
    pub id: String,
    pub q: String,
    pub a: String,
    pub points: f64,
}

/// Partie d'un examen.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ExamPart {
    pub id: String,
    pub title: String,
    pub points: f64,
    pub intro: Option<String>,
    pub context: Option<String>,
    pub questions: Vec<ExamQuestion>,
}

/// Sujet d'examen complet (`exams/eNN.json`).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Exam {
    pub n: u32,
    pub title: String,
    pub duration_minutes: u32,
    pub points: f64,
    pub parts: Vec<ExamPart>,
}

impl Exam {
    /// Total des points répartis sur les parties.
    pub fn distributed_points(&self) -> f64 {
        self.parts.iter().map(|part| part.points).sum()
    }
}

/// Renvoi vers une formation prérequise.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct FormationRef {
    pub formation: String,
    pub module_id: Option<String>,
    pub why: Option<String>,
}

/// Leçon de formation et ses étapes typées.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct FormationLessonFull {
    pub id: String,
    pub title: String,
    pub emoji: String,
    pub minutes: u32,
    /// Étapes dans l'ordre du dialogue (`FormationStep`).
    pub steps: Vec<FormationStep>,
}

/// Formation complète (`formations/*.json`).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct FormationFull {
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
    pub pitch: Vec<String>,
    pub benefits: Vec<String>,
    pub prerequisites: Vec<FormationRef>,
    pub lessons: Vec<FormationLessonFull>,
    pub published_at: Option<String>,
    pub updated_at: Option<String>,
}

impl FormationFull {
    /// Vue minimale attendue par la progression (`akademia-core`).
    pub fn as_core(&self) -> Formation {
        Formation {
            id: self.id.clone(),
            module_id: self.module_id.clone(),
            order: self.order,
            title: self.title.clone(),
            tagline: self.tagline.clone(),
            emoji: self.emoji.clone(),
            color: self.color.clone(),
            level: self.level.clone(),
            minutes: self.minutes,
            lessons: self
                .lessons
                .iter()
                .map(|lesson| FormationLesson {
                    id: lesson.id.clone(),
                    title: lesson.title.clone(),
                    emoji: lesson.emoji.clone(),
                    minutes: lesson.minutes,
                })
                .collect(),
        }
    }
}

/// Quête complète (`quests/*.json`).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct QuestFull {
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
    pub chapters: Vec<String>,
    pub teaser: String,
    pub dialogue: Vec<String>,
    pub outro: String,
    pub context: Vec<String>,
    pub objectives: Vec<String>,
    /// Topologie réseau simulée (voir `netsim.ts`).
    pub net: Option<Value>,
    pub setup: Vec<String>,
    pub setup_pending: Vec<String>,
    pub setup_shell: Vec<String>,
    pub reference: Vec<QuestReference>,
    /// Étapes dans l'ordre de la mission (`QuestStep`).
    pub steps: Vec<QuestStep>,
    pub debrief: Vec<String>,
}

/// Aide-mémoire SQL d'une quête.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct QuestReference {
    pub title: String,
    pub sql: String,
}

impl QuestFull {
    /// Vue minimale attendue par la progression (`akademia-core`).
    pub fn as_core(&self) -> Quest {
        Quest {
            id: self.id.clone(),
            module_id: self.module_id.clone(),
            order: self.order,
            title: self.title.clone(),
            ticket: self.ticket.clone(),
            priority: self.priority.clone(),
            client: self.client.clone(),
            minutes: self.minutes,
            level: self.level.clone(),
        }
    }
}

// ---------- Analyse ----------

fn parse_or_default<T: Default + serde::de::DeserializeOwned>(
    json: &str,
    kind: &str,
    module_id: &str,
) -> T {
    serde_json::from_str(json)
        .unwrap_or_else(|error| panic!("{kind} illisible pour « {module_id} » : {error}"))
}

fn parse_list<T: serde::de::DeserializeOwned>(
    json: Option<&str>,
    kind: &str,
    module_id: &str,
) -> Vec<T> {
    match json {
        Some(json) => parse_or_default(json, kind, module_id),
        None => Vec::new(),
    }
}

/// Index `chapitre -> module` utile aux liens croisés.
pub fn chapter_index() -> HashMap<(&'static str, &'static str), &'static str> {
    let mut index = HashMap::new();
    for module in MODULES {
        for chapter in module.chapters() {
            index.insert((module.id(), chapter.id.as_str()), chapter.file.as_str());
        }
    }
    index
}

#[cfg(test)]
mod tests {
    use std::collections::HashSet;

    use super::*;

    #[test]
    fn registry_covers_the_whole_content_directory() {
        assert!(
            MODULES.len() >= EXPECTED_MODULES,
            "registre incomplet : {} modules",
            MODULES.len()
        );

        // Présence : chaque catégorie de contenu a au moins un exemplaire.
        let formations: usize = MODULES.iter().map(|m| m.assets.formations.len()).sum();
        let quests: usize = MODULES.iter().map(|m| m.assets.quests.len()).sum();
        let exams: usize = MODULES.iter().map(|m| m.assets.exams.len()).sum();
        assert!(formations > 0, "aucune formation dans le contenu");
        assert!(quests > 0, "aucune quête dans le contenu");
        assert!(exams > 0, "aucun examen dans le contenu");

        // Invariant : tous les chapitres enregistrés sont annoncés par le module.
        let chapter_files: usize = MODULES.iter().map(|m| m.assets.chapters.len()).sum();
        assert_eq!(total_chapters(), chapter_files);

        for module in MODULES {
            assert!(module.assets.quiz.is_some(), "{} sans QCM", module.id());
            assert!(
                module.assets.flashcards.is_some(),
                "{} sans cartes",
                module.id()
            );
            assert!(
                module.assets.exam_index.is_some(),
                "{} sans sommaire d'examens",
                module.id()
            );
            assert!(!module.chapters().is_empty(), "{} sans chapitre", module.id());

            // Invariant : chaque fichier enregistré est réellement analysé.
            assert_eq!(
                module.formations().len(),
                module.assets.formations.len(),
                "{} : formation illisible",
                module.id()
            );
            assert_eq!(
                module.quests().len(),
                module.assets.quests.len(),
                "{} : quête illisible",
                module.id()
            );
            assert_eq!(
                module.exams().len(),
                module.assets.exams.len(),
                "{} : examen illisible",
                module.id()
            );
        }
    }

    #[test]
    fn every_module_parses_and_matches_its_directory() {
        let mut ids = HashSet::new();
        for module in MODULES {
            assert!(ids.insert(module.id()), "module en double : {}", module.id());
            let meta = module.meta();
            assert_eq!(meta.id, module.id());
            assert!(!meta.title.is_empty());
            assert!(!meta.parts.is_empty());
            assert_eq!(meta.chapters.len(), module.assets.chapters.len());
            assert_eq!(meta.chapter_count(), module.chapters().len());
            assert!(
                meta.cursus.as_ref().is_some_and(|list| !list.is_empty()),
                "{} sans cursus",
                module.id()
            );

            for chapter in module.chapters() {
                let text = module
                    .chapter_text(&chapter.file)
                    .unwrap_or_else(|| panic!("{} : {} manquant", module.id(), chapter.file));
                assert!(!text.trim().is_empty(), "{} vide", chapter.file);
                assert!(chapter.minutes > 0);
                assert_eq!(module.chapter_content(&chapter.id), Some(text));
            }

            // Tous les fichiers présents dans le registre sont attribués à un chapitre.
            let declared: HashSet<&str> =
                module.chapters().iter().map(|c| c.file.as_str()).collect();
            for (file, _) in module.assets.chapters {
                assert!(declared.contains(file), "{} non déclaré : {file}", module.id());
            }
        }
    }

    #[test]
    fn quizzes_and_cards_are_well_formed() {
        for module in MODULES {
            let quiz = module.quiz();
            assert!(quiz.len() >= 5, "{} : seulement {} questions", module.id(), quiz.len());
            let mut ids = HashSet::new();
            for question in quiz {
                assert!(ids.insert(question.id.as_str()), "question en double");
                assert!((1..=3).contains(&question.difficulty));
                assert!(question.options.len() >= 2);
                assert!(question.answer < question.options.len());
                assert!(!question.explain.is_empty());
                assert!(
                    module.chapters().iter().any(|c| c.id == question.chapter),
                    "{} : chapitre inconnu « {} »",
                    module.id(),
                    question.chapter
                );
            }

            let cards = module.cards();
            assert!(!cards.is_empty(), "{} sans cartes", module.id());
            let mut ids = HashSet::new();
            for card in cards {
                assert!(ids.insert(card.id.as_str()));
                assert!(!card.front.is_empty() && !card.back.is_empty());
            }
        }
    }

    #[test]
    fn exam_index_matches_the_exam_files() {
        for module in MODULES {
            let index = module.exam_index();
            let exams = module.exams();
            assert_eq!(index.len(), exams.len(), "{}", module.id());
            for (item, exam) in index.iter().zip(exams) {
                assert_eq!(item.n, exam.n);
                assert_eq!(item.points, exam.points);
                assert!(exam.parts.iter().all(|part| !part.questions.is_empty()));
                assert!(exam.distributed_points() <= exam.points + 0.01);
            }

            // Invariants : numéros uniques et croissants, recherche cohérente.
            assert!(
                exams.windows(2).all(|pair| pair[0].n < pair[1].n),
                "{} : sujets mal numérotés",
                module.id()
            );
            for exam in exams {
                assert!(!exam.title.trim().is_empty(), "{} : sujet {}", module.id(), exam.n);
                assert_eq!(module.exam(exam.n), Some(exam));
            }
            assert!(module.exam(0).is_none());
            assert!(module.exam(u32::MAX).is_none());
        }
    }

    #[test]
    fn quests_are_complete_and_sorted() {
        let mut total = 0;
        for module in MODULES {
            let mut orders: Vec<u32> = module
                .formations()
                .iter()
                .map(|formation| formation.order.unwrap_or(99))
                .collect();
            assert!(orders.windows(2).all(|pair| pair[0] <= pair[1]));
            orders.clear();

            let mut ids = HashSet::new();
            for formation in module.formations() {
                assert!(ids.insert(formation.id.clone()));
                assert_eq!(formation.module_id, module.id());
                assert!(!formation.lessons.is_empty(), "{}", formation.id);
                assert!(formation.lessons.iter().all(|lesson| !lesson.steps.is_empty()));
                let core = formation.as_core();
                assert_eq!(core.lessons.len(), formation.lessons.len());
                assert_eq!(core.id, formation.id);
            }

            let mut ids = HashSet::new();
            for quest in module.quests() {
                total += 1;
                assert!(ids.insert(quest.id.clone()));
                assert_eq!(quest.module_id, module.id());
                assert!(!quest.steps.is_empty(), "{} sans étape", quest.id);
                assert!(!quest.objectives.is_empty(), "{} sans objectif", quest.id);
                assert!(matches!(
                    quest.priority.as_str(),
                    "Normale" | "Haute" | "Critique"
                ));
                assert_eq!(quest.as_core().id, quest.id);
            }
            let orders: Vec<u32> = module
                .quests()
                .iter()
                .map(|quest| quest.order.unwrap_or(99))
                .collect();
            assert!(orders.windows(2).all(|pair| pair[0] <= pair[1]));
        }
        assert!(total > 0, "aucune quête dans le contenu");
    }

    #[test]
    fn modules_are_sorted_by_title_and_lookupable() {
        let list = modules();
        assert_eq!(list.len(), MODULES.len());
        let titles: Vec<String> = list.iter().map(|m| m.meta().title.clone()).collect();
        let mut sorted = titles.clone();
        sorted.sort();
        assert_eq!(titles, sorted);

        let linux = module("linux-admin").expect("linux-admin");
        assert!(linux.formation("permissions").is_some() || !linux.formations().is_empty());
        assert!(linux.quest("").is_none());
        assert!(module("inexistant").is_none());

        let oracle = module("bdd-oracle").expect("bdd-oracle");
        let formation = oracle.formation("select").expect("formation select");
        assert!(formation.title.contains("SELECT"));
        assert_eq!(formation.as_core().module_id, "bdd-oracle");
    }

    #[test]
    fn formation_steps_are_fully_typed() {
        let mut counts = HashMap::new();
        for module in MODULES {
            for formation in module.formations() {
                for lesson in &formation.lessons {
                    for step in &lesson.steps {
                        *counts.entry(step.type_name()).or_insert(0usize) += 1;
                        assert_ne!(
                            *step,
                            FormationStep::Unknown,
                            "{} / {} / {} : étape de type inconnu",
                            module.id(),
                            formation.id,
                            lesson.id
                        );
                        match step {
                            FormationStep::Say { text, .. } => assert!(!text.trim().is_empty()),
                            FormationStep::Code { sql, .. } => {
                                assert!(!sql.trim().is_empty(), "{} : code vide", lesson.id)
                            }
                            FormationStep::Choice {
                                q, options, answer, explain, ..
                            } => {
                                assert!(!q.trim().is_empty() && !explain.trim().is_empty());
                                assert!(options.len() >= 2, "{} : {} choix", lesson.id, options.len());
                                assert!(*answer < options.len(), "{} : réponse hors limites", lesson.id);
                            }
                            FormationStep::Prereq {
                                formation: target,
                                module_id,
                                ..
                            } => {
                                let owner = module_id
                                    .as_deref()
                                    .and_then(crate::module)
                                    .unwrap_or(module);
                                assert!(
                                    owner.formation(target).is_some(),
                                    "{} : prérequis « {target} » introuvable",
                                    lesson.id
                                );
                            }
                            FormationStep::Exercise {
                                q,
                                solution,
                                explain,
                                ..
                            } => {
                                assert!(!q.trim().is_empty());
                                assert!(!solution.trim().is_empty(), "{} sans solution", lesson.id);
                                assert!(!explain.trim().is_empty());
                            }
                            FormationStep::Terminal { missions, .. } => {
                                assert!(!missions.is_empty(), "{} : atelier vide", lesson.id);
                                for mission in missions {
                                    assert!(!mission.prompt.trim().is_empty());
                                    assert!(!mission.explain.trim().is_empty());
                                    assert!(
                                        !mission.check.is_empty(),
                                        "{} : mission sans condition",
                                        lesson.id
                                    );
                                }
                            }
                            FormationStep::Unknown => unreachable!(),
                        }
                    }
                }
            }
        }

        // Présence de chaque forme, sans figer les volumes : enrichir le
        // contenu ne doit pas casser les tests.
        for kind in ["say", "code", "exercise", "choice", "prereq", "terminal"] {
            assert!(
                counts.get(kind).copied().unwrap_or(0) > 0,
                "aucune étape « {kind} » dans le contenu"
            );
        }
        assert_eq!(counts.len(), 6, "types d'étapes inattendus : {counts:?}");
    }

    #[test]
    fn quest_steps_are_fully_typed_and_playable() {
        fn devices(quest: &QuestFull) -> HashSet<String> {
            quest
                .net
                .as_ref()
                .and_then(|net| net.get("devices"))
                .and_then(Value::as_array)
                .map(|list| {
                    list.iter()
                        .filter_map(|device| device.get("id").and_then(Value::as_str))
                        .map(str::to_string)
                        .collect()
                })
                .unwrap_or_default()
        }

        let mut counts = HashMap::new();
        for module in MODULES {
            for quest in module.quests() {
                let mut ids = HashSet::new();
                let devices = devices(quest);
                for step in &quest.steps {
                    *counts.entry(step.kind()).or_insert(0usize) += 1;
                    assert_ne!(
                        *step,
                        QuestStep::Unknown,
                        "{} : étape de type inconnu",
                        quest.id
                    );
                    assert!(ids.insert(step.id()), "{} : étape « {} » en double", quest.id, step.id());
                    assert!(!step.title().trim().is_empty(), "{} : titre vide", quest.id);
                    assert!(!step.task().trim().is_empty(), "{} / {} : consigne vide", quest.id, step.id());
                    assert!(!step.explain().trim().is_empty(), "{} / {} : pas d'explication", quest.id, step.id());

                    match step {
                        QuestStep::Sql {
                            checks, solution, ..
                        } => {
                            assert!(!checks.is_empty(), "{} / {} : aucun critère", quest.id, step.id());
                            assert!(!solution.trim().is_empty(), "{} / {} : requête vide", quest.id, step.id());
                        }
                        QuestStep::Plsql { review, solution, .. } => {
                            assert!(!review.is_empty(), "{} / {} : revue vide", quest.id, step.id());
                            assert!(!solution.trim().is_empty());
                            assert!(review.iter().all(|item| !item.pattern.trim().is_empty()));
                        }
                        QuestStep::Choice {
                            options, answer, ..
                        } => {
                            assert!(options.len() >= 2);
                            assert!(*answer < options.len(), "{} / {} : réponse hors limites", quest.id, step.id());
                        }
                        QuestStep::Shell {
                            checks, solution, ..
                        } => {
                            assert!(!checks.is_empty());
                            assert!(!solution.trim().is_empty());
                        }
                        QuestStep::Cli {
                            devices: consoles,
                            checks,
                            solution,
                            ..
                        } => {
                            assert!(!checks.is_empty());
                            assert!(!consoles.is_empty() && !solution.is_empty());
                            assert!(quest.net.is_some(), "{} / {} : étape cli sans réseau", quest.id, step.id());
                            for console in consoles {
                                assert!(devices.contains(console), "{} / {} : équipement inconnu {console}", quest.id, step.id());
                            }
                            for block in solution {
                                assert!(devices.contains(&block.device), "{} / {} : console inconnue {}", quest.id, step.id(), block.device);
                                assert!(!block.lines.is_empty());
                            }
                        }
                        QuestStep::Fields { fields, artifact, .. } => {
                            assert!(!fields.is_empty());
                            for field in fields {
                                assert!(!field.id.trim().is_empty() && !field.label.trim().is_empty());
                                assert_ne!(field.answer, QuestCell::Null, "{} / {} : réponse nulle", quest.id, step.id());
                                assert!(field.accepted().iter().all(|value| *value != &QuestCell::Null));
                            }
                            if let Some(artifact) = artifact {
                                assert!(!artifact.is_empty());
                                assert!(!artifact.contains(&QuestArtifact::Unknown));
                            }
                        }
                        QuestStep::Config {
                            filename,
                            review,
                            solution,
                            ..
                        } => {
                            assert!(!filename.trim().is_empty());
                            assert!(!review.is_empty() && !solution.trim().is_empty());
                        }
                        QuestStep::Unknown => unreachable!(),
                    }
                }
            }
        }

        // Présence de chaque forme, sans figer les volumes.
        for kind in ["sql", "plsql", "choice", "shell", "cli", "fields", "config"] {
            assert!(
                counts.get(kind).copied().unwrap_or(0) > 0,
                "aucune étape de quête « {kind} » dans le contenu"
            );
        }
        assert_eq!(counts.len(), 7, "types d'étapes inattendus : {counts:?}");
    }

    #[test]
    fn chapter_index_lists_every_chapter() {
        let index = chapter_index();
        assert_eq!(index.len(), total_chapters());
        for module in MODULES {
            for chapter in module.chapters() {
                assert_eq!(
                    index.get(&(module.id(), chapter.id.as_str())).copied(),
                    Some(chapter.file.as_str()),
                    "{} / {} absent de l'index",
                    module.id(),
                    chapter.id
                );
            }
        }
    }
}
