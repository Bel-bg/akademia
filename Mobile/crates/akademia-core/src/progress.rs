//! Progression : fonctions pures `état -> nouvel état + résumé`.
//!
//! Portage de `frontend/src/lib/progress.ts`. Deux écarts assumés, documentés :
//! le jour courant est un paramètre (`today`) au lieu d'être lu implicitement,
//! et la répétition espacée (type SM-2) est exposée pour les tests.

use std::collections::{HashMap, HashSet};

use serde::de::DeserializeOwned;
use serde_json::{Map, Value};

use crate::date::{add_days, diff_days, now_iso8601, uid};
use crate::gamification::{evaluate_badges, level_from_xp, Ctx, XP};
use crate::theme::Theme;
use crate::types::{
    Attempt, AttemptKind, Counters, Daily, ExamBest, FiliereId, Formation, Quest, ReviewItem,
    Summary, UserState, XpLine,
};

// ---------- État ----------

/// Filière normalisée (`normalizeFiliere`).
pub fn normalize_filiere(value: Option<&str>) -> Option<FiliereId> {
    FiliereId::parse(value?)
}

/// Thème imposé par la filière : AIP → violet, sinon ciel.
pub fn theme_for_filiere(filiere: Option<FiliereId>) -> Theme {
    match filiere {
        Some(FiliereId::Aip) => Theme::Violet,
        _ => Theme::Ciel,
    }
}

/// État initial d'un nouvel utilisateur.
pub fn default_state(today: &str) -> UserState {
    UserState {
        daily: Daily {
            date: today.to_string(),
            xp: 0,
        },
        daily_goal: XP::DAILY_GOAL,
        counters: Counters::default(),
        ..UserState::default()
    }
}

/// État normalisé à partir d'un JSON (persisté ou renvoyé par l'API).
///
/// Les champs absents prennent leur valeur par défaut ; la filière et le thème
/// sont recalculés comme sur le web.
pub fn normalize_state(raw: &str) -> UserState {
    let value: Value = serde_json::from_str(raw).unwrap_or(Value::Null);
    normalize_state_value(&value)
}

/// Variante [`normalize_state`] sur une valeur JSON déjà analysée.
///
/// La lecture est **tolérante champ par champ** : une valeur illisible (type
/// inattendu, ancien format, entrée corrompue d'une table) ne fait perdre que
/// ce champ-là, jamais toute la progression. Un JSON qui n'est pas un objet
/// donne l'état par défaut.
pub fn normalize_state_value(raw: &Value) -> UserState {
    let Some(object) = raw.as_object() else {
        return normalize(UserState::default());
    };

    let mut state = UserState::default();
    state.v = pick(object, "v").unwrap_or(state.v);
    state.filiere = pick(object, "filiere");
    state.xp = pick(object, "xp").unwrap_or(state.xp);
    state.streak = pick(object, "streak").unwrap_or(state.streak);
    state.best_streak = pick(object, "bestStreak").unwrap_or(state.best_streak);
    state.last_active = pick(object, "lastActive");
    state.daily = daily(object);
    state.daily_goal = pick(object, "dailyGoal").unwrap_or(state.daily_goal);
    state.chapters_read = map_of(object, "chaptersRead");
    state.formations = map_of(object, "formations");
    state.quests = map_of_opt(object, "quests");
    state.attempts = vec_of(object, "attempts");
    state.badges = map_of(object, "badges");
    state.review = map_of(object, "review");
    state.chapter_stats = map_of(object, "chapterStats");
    state.exam_best = map_of(object, "examBest");
    state.counters = counters(object);
    normalize(state)
}

/// Lit un champ, `None` s'il est absent ou illisible.
fn pick<T: DeserializeOwned>(object: &Map<String, Value>, key: &str) -> Option<T> {
    serde_json::from_value(object.get(key)?.clone()).ok()
}

/// Lit une table clé → valeur, en ignorant les seules entrées illisibles.
fn map_of<T: DeserializeOwned>(object: &Map<String, Value>, key: &str) -> HashMap<String, T> {
    object
        .get(key)
        .and_then(Value::as_object)
        .map(|entries| {
            entries
                .iter()
                .filter_map(|(name, value)| {
                    serde_json::from_value(value.clone())
                        .ok()
                        .map(|parsed| (name.clone(), parsed))
                })
                .collect()
        })
        .unwrap_or_default()
}

/// Table optionnelle (absente = `None`, présente mais vide = `Some({})`).
fn map_of_opt<T: DeserializeOwned>(
    object: &Map<String, Value>,
    key: &str,
) -> Option<HashMap<String, T>> {
    object
        .get(key)
        .and_then(Value::as_object)
        .map(|entries| {
            entries
                .iter()
                .filter_map(|(name, value)| {
                    serde_json::from_value(value.clone())
                        .ok()
                        .map(|parsed| (name.clone(), parsed))
                })
                .collect()
        })
}

/// Lit une liste, en ignorant les seuls éléments illisibles.
fn vec_of<T: DeserializeOwned>(object: &Map<String, Value>, key: &str) -> Vec<T> {
    object
        .get(key)
        .and_then(Value::as_array)
        .map(|items| {
            items
                .iter()
                .filter_map(|value| serde_json::from_value(value.clone()).ok())
                .collect()
        })
        .unwrap_or_default()
}

/// Objectif du jour, champ par champ.
fn daily(object: &Map<String, Value>) -> Daily {
    let mut daily = Daily::default();
    if let Some(entries) = object.get("daily").and_then(Value::as_object) {
        daily.date = pick(entries, "date").unwrap_or(daily.date);
        daily.xp = pick(entries, "xp").unwrap_or(daily.xp);
    }
    daily
}

/// Compteurs, champ par champ (un compteur corrompu n'annule pas les autres).
fn counters(object: &Map<String, Value>) -> Counters {
    let mut counters = Counters::default();
    let Some(entries) = object.get("counters").and_then(Value::as_object) else {
        return counters;
    };
    counters.quizzes = pick(entries, "quizzes").unwrap_or(counters.quizzes);
    counters.perfect_quizzes = pick(entries, "perfectQuizzes").unwrap_or(counters.perfect_quizzes);
    counters.blitz_best = pick(entries, "blitzBest").unwrap_or(counters.blitz_best);
    counters.max_combo = pick(entries, "maxCombo").unwrap_or(counters.max_combo);
    counters.cards_known = pick(entries, "cardsKnown").unwrap_or(counters.cards_known);
    counters.exams = pick(entries, "exams").unwrap_or(counters.exams);
    counters.formations = pick(entries, "formations").unwrap_or(counters.formations);
    counters.quests = pick(entries, "quests");
    counters
}

fn normalize(mut state: UserState) -> UserState {
    state.theme = theme_for_filiere(state.filiere);
    state.daily_goal = XP::DAILY_GOAL;
    state
}

/// Change la filière (et donc le thème), comme `applySetFiliere`.
pub fn apply_set_filiere(state: &UserState, filiere: FiliereId) -> UserState {
    UserState {
        filiere: Some(filiere),
        theme: theme_for_filiere(Some(filiere)),
        ..state.clone()
    }
}

/// Compte sans activité.
pub fn is_fresh(state: &UserState) -> bool {
    state.xp == 0 && state.attempts.is_empty() && state.chapters_read.is_empty()
}

// ---------- Mécanique interne ----------

struct Touched {
    state: UserState,
    goal_reached: bool,
}

/// Ajoute de l'XP, met à jour la série et l'objectif du jour.
fn touch(state: &UserState, today: &str, gain: i64) -> Touched {
    let streak = if state.last_active.as_deref() != Some(today) {
        match state.last_active.as_deref() {
            Some(last) if diff_days(last, today) == 1 => state.streak + 1,
            _ => 1,
        }
    } else {
        state.streak
    };

    let mut daily = if state.daily.date == today {
        state.daily.clone()
    } else {
        Daily {
            date: today.to_string(),
            xp: 0,
        }
    };
    let before = daily.xp;
    daily.xp += gain;
    let goal_reached = before < state.daily_goal && daily.xp >= state.daily_goal;
    let mut total = state.xp + gain;
    if goal_reached {
        daily.xp += XP::DAILY_BONUS;
        total += XP::DAILY_BONUS;
    }

    Touched {
        state: UserState {
            xp: total,
            streak,
            best_streak: state.best_streak.max(streak),
            last_active: Some(today.to_string()),
            daily,
            ..state.clone()
        },
        goal_reached,
    }
}

/// Attribue les badges nouvellement mérités (jusqu'à 3 passes : un badge peut
/// en débloquer un autre via les niveaux).
fn with_badges(
    mut state: UserState,
    ctx: &Ctx,
    lines: &mut Vec<XpLine>,
) -> (UserState, Vec<String>, i64) {
    let mut all: Vec<String> = Vec::new();
    for _ in 0..3 {
        let ids = evaluate_badges(&state, ctx);
        if ids.is_empty() {
            break;
        }
        let now = now_iso8601();
        let mut badges = state.badges.clone();
        for id in &ids {
            badges.insert((*id).to_string(), now.clone());
        }
        let bonus = ids.len() as i64 * XP::BADGE;
        state.badges = badges;
        state.xp += bonus;
        state.daily.xp += bonus;
        all.extend(ids.into_iter().map(str::to_string));
    }

    if !all.is_empty() {
        let suffix = if all.len() > 1 { "s" } else { "" };
        lines.push(XpLine {
            label: format!("{} badge{suffix} débloqué{suffix}", all.len()),
            xp: all.len() as i64 * XP::BADGE,
        });
    }
    let extra = all.len() as i64 * XP::BADGE;
    (state, all, extra)
}

fn push_attempt(state: UserState, attempt: Attempt) -> UserState {
    let mut attempts = state.attempts;
    attempts.push(attempt);
    // Le web ne garde que les 300 dernières tentatives.
    let excess = attempts.len().saturating_sub(300);
    if excess > 0 {
        attempts.drain(0..excess);
    }
    UserState { attempts, ..state }
}

#[allow(clippy::too_many_arguments)]
fn finish(
    state: UserState,
    ctx: &Ctx,
    today: &str,
    score: f64,
    max: f64,
    mut lines: Vec<XpLine>,
    gain: i64,
) -> (UserState, Summary) {
    let touched = touch(&state, today, gain);
    if touched.goal_reached {
        lines.push(XpLine {
            label: "Objectif du jour atteint".to_string(),
            xp: XP::DAILY_BONUS,
        });
    }
    let prev_level = level_from_xp(state.xp);
    let (state, new_badges, badge_xp) = with_badges(touched.state, ctx, &mut lines);
    let new_level = level_from_xp(state.xp);
    let total = gain + if touched.goal_reached { XP::DAILY_BONUS } else { 0 } + badge_xp;

    let summary = Summary {
        xp: total,
        lines,
        level_up: new_level > prev_level,
        prev_level,
        new_level,
        new_badges,
        score,
        max,
    };
    (state, summary)
}

// ---------- Répétition espacée adaptative (type SM-2) ----------

/// Intervalles historiques par boîte Leitner (1..5), en jours.
pub const BOX_DAYS: [i64; 5] = [1, 3, 7, 14, 30];
/// Au-delà de cet intervalle, la question est considérée maîtrisée.
pub const GRADUATE_DAYS: i64 = 60;

/// Boîte correspondant à un intervalle.
pub fn box_of(interval: i64) -> i64 {
    match interval {
        i if i <= 1 => 1,
        i if i <= 3 => 2,
        i if i <= 7 => 3,
        i if i <= 14 => 4,
        _ => 5,
    }
}

/// Réponse juste : l'intervalle s'allonge, la facilité augmente un peu.
/// `None` quand l'élément est maîtrisé (il sort de la file).
pub fn promote(item: &ReviewItem, today: &str) -> Option<ReviewItem> {
    let prev = item
        .ivl
        .or_else(|| {
            let index = (item.box_ - 1).clamp(0, 4) as usize;
            BOX_DAYS.get(index).copied()
        })
        .unwrap_or(1);
    let ease = (item.ease.unwrap_or(2.5) + 0.05).min(3.0);
    let interval = if prev <= 1 {
        3
    } else if prev <= 3 {
        7
    } else {
        (prev as f64 * ease).round() as i64
    };
    if interval >= GRADUATE_DAYS {
        return None;
    }
    Some(ReviewItem {
        box_: box_of(interval),
        due: add_days(today, interval),
        seen: item.seen + 1,
        ivl: Some(interval),
        ease: Some(ease),
        lapses: Some(item.lapses.unwrap_or(0)),
    })
}

/// Réponse fausse : retour en boîte 1, facilité abaissée (plancher 1,3).
pub fn demote(item: Option<&ReviewItem>, today: &str) -> ReviewItem {
    ReviewItem {
        box_: 1,
        due: add_days(today, 1),
        seen: item.map(|i| i.seen).unwrap_or(0) + 1,
        ivl: Some(1),
        ease: Some(
            (item.and_then(|i| i.ease).unwrap_or(2.5) - 0.2).max(1.3),
        ),
        lapses: Some(item.and_then(|i| i.lapses).unwrap_or(0) + 1),
    }
}

/// Clé de révision d'une question : `moduleId:questionId`.
pub fn review_key(module_id: &str, id: &str) -> String {
    format!("{module_id}:{id}")
}

/// Questions à réviser aujourd'hui (hors cartes mémoire).
pub fn due_question_ids(state: &UserState, module_id: &str, today: &str) -> Vec<String> {
    let prefix = format!("{module_id}:");
    let cards = format!("{module_id}:fc:");
    let mut ids: Vec<String> = state
        .review
        .iter()
        .filter(|(key, item)| {
            key.starts_with(&prefix) && !key.starts_with(&cards) && item.due.as_str() <= today
        })
        .map(|(key, _)| key[prefix.len()..].to_string())
        .collect();
    ids.sort();
    ids
}

/// Cartes mémoire à réviser aujourd'hui.
pub fn due_card_ids(state: &UserState, module_id: &str, today: &str) -> Vec<String> {
    let cards = format!("{module_id}:fc:");
    let mut ids: Vec<String> = state
        .review
        .iter()
        .filter(|(key, item)| key.starts_with(&cards) && item.due.as_str() <= today)
        .map(|(key, _)| key[cards.len()..].to_string())
        .collect();
    ids.sort();
    ids
}

/// Cartes déjà connues (présentes dans la file de révision).
pub fn known_card_ids(state: &UserState, module_id: &str) -> HashSet<String> {
    let cards = format!("{module_id}:fc:");
    state
        .review
        .keys()
        .filter(|key| key.starts_with(&cards))
        .map(|key| key[cards.len()..].to_string())
        .collect()
}

// ---------- Actions ----------

/// Chapitre lu : 25 XP, une seule fois par chapitre.
pub fn apply_chapter_read(
    state: &UserState,
    ctx: &Ctx,
    today: &str,
    module_id: &str,
    chapter_id: &str,
) -> (UserState, Option<Summary>) {
    let read = state.chapters_read.get(module_id).cloned().unwrap_or_default();
    if read.iter().any(|id| id == chapter_id) {
        return (state.clone(), None);
    }

    let mut chapters_read = state.chapters_read.clone();
    chapters_read
        .entry(module_id.to_string())
        .or_default()
        .push(chapter_id.to_string());

    let next = UserState {
        chapters_read,
        ..state.clone()
    };
    let lines = vec![XpLine {
        label: "Chapitre terminé".to_string(),
        xp: XP::CHAPTER_READ,
    }];
    let (state, summary) = finish(next, ctx, today, 1.0, 1.0, lines, XP::CHAPTER_READ);
    (state, Some(summary))
}

/// Leçon de formation terminée : 20 XP, +60 XP quand la formation est complète.
pub fn apply_formation_lesson(
    state: &UserState,
    ctx: &Ctx,
    today: &str,
    formation: &Formation,
    lesson_id: &str,
) -> (UserState, Option<Summary>) {
    let key = format!("{}:{}", formation.module_id, formation.id);
    let done = state.formations.get(&key).cloned().unwrap_or_default();
    if done.iter().any(|id| id == lesson_id)
        || !formation.lessons.iter().any(|lesson| lesson.id == lesson_id)
    {
        return (state.clone(), None);
    }

    let mut next_done = done.clone();
    next_done.push(lesson_id.to_string());
    let finished = formation
        .lessons
        .iter()
        .all(|lesson| next_done.iter().any(|id| id == &lesson.id));

    let mut lines = vec![XpLine {
        label: "Leçon terminée".to_string(),
        xp: XP::FORMATION_LESSON,
    }];
    let mut gain = XP::FORMATION_LESSON;
    if finished {
        lines.push(XpLine {
            label: format!("Formation « {} » terminée", formation.title),
            xp: XP::FORMATION_DONE,
        });
        gain += XP::FORMATION_DONE;
    }

    let mut formations = state.formations.clone();
    formations.insert(key, next_done.clone());
    let next = UserState {
        formations,
        counters: Counters {
            formations: state.counters.formations + i64::from(finished),
            ..state.counters
        },
        ..state.clone()
    };

    let (state, summary) = finish(
        next,
        ctx,
        today,
        next_done.len() as f64,
        formation.lessons.len() as f64,
        lines,
        gain,
    );
    (state, Some(summary))
}

/// Mission terminée : 90 XP, une seule fois par mission.
pub fn apply_quest(
    state: &UserState,
    ctx: &Ctx,
    today: &str,
    quest: &Quest,
    total: usize,
) -> (UserState, Option<Summary>) {
    let done = state.quests_done(&quest.module_id).to_vec();
    if done.iter().any(|id| id == &quest.id) {
        return (state.clone(), None);
    }

    let mut next_done = done;
    next_done.push(quest.id.clone());

    let mut quests = state.quests.clone().unwrap_or_default();
    quests.insert(quest.module_id.clone(), next_done.clone());

    let next = UserState {
        quests: Some(quests),
        counters: Counters {
            quests: Some(state.counters.quests() + 1),
            ..state.counters
        },
        ..state.clone()
    };

    let lines = vec![XpLine {
        label: format!("Mission « {} » accomplie", quest.title),
        xp: XP::QUEST_DONE,
    }];
    let (state, summary) = finish(
        next,
        ctx,
        today,
        next_done.len() as f64,
        total.max(next_done.len()) as f64,
        lines,
        XP::QUEST_DONE,
    );
    (state, Some(summary))
}

/// Réponse d'un QCM pendant une session.
#[derive(Clone, Debug)]
pub struct QuizResult {
    pub id: String,
    pub chapter: String,
    pub correct: bool,
    pub answer_index: usize,
    pub elapsed_seconds: f64,
}

/// Entrée d'un QCM terminé.
#[derive(Clone, Debug)]
pub struct QuizInput {
    pub module_id: String,
    pub kind: AttemptKind,
    pub label: String,
    pub results: Vec<QuizResult>,
    /// XP déjà calculé par la session (bonnes réponses, combo, rapidité).
    pub answer_xp: i64,
    pub max_combo: i64,
}

/// QCM terminé : XP des réponses, bonus de sans-faute (≥ 5 questions), mise à
/// jour de la répétition espacée et des statistiques par chapitre.
pub fn apply_quiz(state: &UserState, ctx: &Ctx, today: &str, input: &QuizInput) -> (UserState, Summary) {
    let total = input.results.len();
    let ok = input.results.iter().filter(|r| r.correct).count();
    let perfect = total >= 5 && ok == total;
    let is_blitz = input.kind == AttemptKind::Blitz;

    let mut lines = Vec::new();
    if input.answer_xp > 0 {
        lines.push(XpLine {
            label: format!(
                "{ok} bonne{} réponse{}",
                if ok > 1 { "s" } else { "" },
                if ok > 1 { "s" } else { "" }
            ),
            xp: input.answer_xp,
        });
    }

    let mut bonus = 0;
    if !is_blitz {
        if perfect {
            bonus = XP::PERFECT_QUIZ;
            lines.push(XpLine {
                label: "Sans faute !".to_string(),
                xp: bonus,
            });
        } else if total >= 5 && ok as f64 / total as f64 >= 0.8 {
            bonus = XP::GOOD_QUIZ;
            lines.push(XpLine {
                label: "Plus de 80 %".to_string(),
                xp: bonus,
            });
        }
    }

    let mut review = state.review.clone();
    let mut stats = state.chapter_stats.clone();
    for result in &input.results {
        let key = review_key(&input.module_id, &result.id);
        let current = review.get(&key);
        if result.correct {
            if let Some(item) = current {
                match promote(item, today) {
                    Some(next) => {
                        review.insert(key.clone(), next);
                    }
                    None => {
                        review.remove(&key);
                    }
                }
            }
        } else {
            review.insert(key, demote(current, today));
        }

        let stat_key = format!("{}:{}", input.module_id, result.chapter);
        let stat = stats.entry(stat_key).or_default();
        stat.answered += 1;
        if result.correct {
            stat.correct += 1;
        }
    }

    let next = UserState {
        review,
        chapter_stats: stats,
        counters: Counters {
            quizzes: state.counters.quizzes + i64::from(!is_blitz),
            perfect_quizzes: state.counters.perfect_quizzes + i64::from(perfect && !is_blitz),
            blitz_best: if is_blitz {
                state.counters.blitz_best.max(ok as i64)
            } else {
                state.counters.blitz_best
            },
            max_combo: state.counters.max_combo.max(input.max_combo),
            ..state.counters
        },
        ..state.clone()
    };

    let gain = input.answer_xp + bonus;
    let next = push_attempt(
        next,
        Attempt {
            id: uid(),
            at: now_iso8601(),
            module_id: input.module_id.clone(),
            kind: input.kind,
            label: input.label.clone(),
            score: ok as f64,
            max: total as f64,
            xp: gain,
        },
    );
    finish(
        next,
        ctx,
        today,
        ok as f64,
        total as f64,
        lines,
        gain,
    )
}

/// Entrée d'un examen terminé.
#[derive(Clone, Debug)]
pub struct ExamInput {
    pub module_id: String,
    pub n: u32,
    pub label: String,
    pub score: f64,
    pub max: f64,
}

/// Examen terminé : jusqu'à 200 XP à la première tentative, puis 10 XP de
/// participation + la progression sur le meilleur score.
pub fn apply_exam(state: &UserState, ctx: &Ctx, today: &str, input: &ExamInput) -> (UserState, Summary) {
    let key = format!("{}:{}", input.module_id, input.n);
    let previous = state.exam_best.get(&key).copied();
    let mut lines = Vec::new();

    let gain = match previous {
        None => {
            let gain = ((input.score / input.max) * 200.0).round() as i64;
            lines.push(XpLine {
                label: format!(
                    "Première tentative : {}/{}",
                    (input.score * 100.0).round() / 100.0,
                    input.max
                ),
                xp: gain,
            });
            gain
        }
        Some(previous) => {
            let improvement =
                (((input.score - previous.score) / input.max) * 200.0).round().max(0.0) as i64;
            lines.push(XpLine {
                label: "Participation".to_string(),
                xp: 10,
            });
            if improvement > 0 {
                lines.push(XpLine {
                    label: "Progression sur ton meilleur score".to_string(),
                    xp: improvement,
                });
            }
            10 + improvement
        }
    };

    let best = match previous {
        Some(previous) if input.score <= previous.score => previous,
        _ => ExamBest {
            score: input.score,
            max: input.max,
        },
    };

    let mut exam_best = state.exam_best.clone();
    exam_best.insert(key, best);

    let next = UserState {
        exam_best,
        counters: Counters {
            exams: state.counters.exams + 1,
            ..state.counters
        },
        ..state.clone()
    };
    let next = push_attempt(
        next,
        Attempt {
            id: uid(),
            at: now_iso8601(),
            module_id: input.module_id.clone(),
            kind: AttemptKind::Exam,
            label: input.label.clone(),
            score: input.score,
            max: input.max,
            xp: gain,
        },
    );
    finish(next, ctx, today, input.score, input.max, lines, gain)
}

/// Entrée d'une session de cartes mémoire.
#[derive(Clone, Debug)]
pub struct CardsInput {
    pub module_id: String,
    pub known: Vec<String>,
    pub unknown: Vec<String>,
}

/// Session de cartes : 2 XP par carte maîtrisée (plafond 40), planification SM-2.
pub fn apply_cards(state: &UserState, ctx: &Ctx, today: &str, input: &CardsInput) -> (UserState, Summary) {
    let mut review = state.review.clone();

    for id in &input.known {
        let key = format!("{}:fc:{}", input.module_id, id);
        match review.get(&key).cloned() {
            Some(current) => match promote(&current, today) {
                Some(next) => {
                    review.insert(key, next);
                }
                None => {
                    review.remove(&key);
                }
            },
            None => {
                review.insert(
                    key,
                    ReviewItem {
                        box_: 2,
                        due: add_days(today, 3),
                        seen: 1,
                        ivl: Some(3),
                        ease: Some(2.5),
                        lapses: Some(0),
                    },
                );
            }
        }
    }

    for id in &input.unknown {
        let key = format!("{}:fc:{}", input.module_id, id);
        let current = review.get(&key).cloned();
        review.insert(key, demote(current.as_ref(), today));
    }

    let gain = (input.known.len() as i64 * XP::CARD_KNOWN).min(XP::CARD_CAP);
    let lines = if gain > 0 {
        vec![XpLine {
            label: format!(
                "{} carte{} maîtrisée{}",
                input.known.len(),
                if input.known.len() > 1 { "s" } else { "" },
                if input.known.len() > 1 { "s" } else { "" }
            ),
            xp: gain,
        }]
    } else {
        Vec::new()
    };

    let next = UserState {
        review,
        counters: Counters {
            cards_known: state.counters.cards_known + input.known.len() as i64,
            ..state.counters
        },
        ..state.clone()
    };

    let score = input.known.len() as f64;
    let max = (input.known.len() + input.unknown.len()) as f64;
    let next = push_attempt(
        next,
        Attempt {
            id: uid(),
            at: now_iso8601(),
            module_id: input.module_id.clone(),
            kind: AttemptKind::Cards,
            label: "Cartes mémoire".to_string(),
            score,
            max,
            xp: gain,
        },
    );
    finish(next, ctx, today, score, max, lines, gain)
}

/// Nombre total de badges (dénominateur des collections).
pub fn badge_progress_total() -> usize {
    crate::gamification::BADGES.len()
}

/// Résumé vide utile aux tests.
#[cfg(test)]
fn empty_ctx() -> Ctx<'static> {
    Ctx { modules: &[] }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::gamification::BADGES;
    use crate::types::FormationLesson;

    const TODAY: &str = "2026-11-29";

    fn quiz_input(correct: usize, wrong: usize, xp: i64, combo: i64) -> QuizInput {
        let mut results = Vec::new();
        for i in 0..correct {
            results.push(QuizResult {
                id: format!("q{i}"),
                chapter: "c1".into(),
                correct: true,
                answer_index: 0,
                elapsed_seconds: 4.0,
            });
        }
        for i in 0..wrong {
            results.push(QuizResult {
                id: format!("w{i}"),
                chapter: "c1".into(),
                correct: false,
                answer_index: 1,
                elapsed_seconds: 9.0,
            });
        }
        QuizInput {
            module_id: "bdd-oracle".into(),
            kind: AttemptKind::Qcm,
            label: "QCM chapitre 1".into(),
            results,
            answer_xp: xp,
            max_combo: combo,
        }
    }

    #[test]
    fn default_state_matches_the_web() {
        let state = default_state(TODAY);
        assert_eq!(state.v, 1);
        assert_eq!(state.daily_goal, 50);
        assert_eq!(state.daily.date, TODAY);
        assert_eq!(state.theme, Theme::Ciel);
        assert!(is_fresh(&state));
    }

    #[test]
    fn chapter_read_gives_25_xp_once() {
        let ctx = empty_ctx();
        let state = default_state(TODAY);

        let (state, summary) = apply_chapter_read(&state, &ctx, TODAY, "linux-admin", "c1");
        let summary = summary.unwrap();
        // 25 XP de chapitre + 20 XP du badge « Curieux »
        assert_eq!(summary.xp, 45);
        assert_eq!(state.xp, 45);
        assert_eq!(state.total_chapters_read(), 1);
        assert!(state.badges.contains_key("reader-1"));
        assert_eq!(state.streak, 1);

        // Deuxième lecture : aucun effet
        let (again, summary) = apply_chapter_read(&state, &ctx, TODAY, "linux-admin", "c1");
        assert!(summary.is_none());
        assert_eq!(again.xp, 45);
    }

    #[test]
    fn daily_goal_pays_the_bonus_once() {
        let ctx = empty_ctx();
        let state = default_state(TODAY);
        let (state, _) = apply_chapter_read(&state, &ctx, TODAY, "linux-admin", "c1");
        // 25 XP de chapitre + 20 XP du badge « Curieux »
        assert_eq!(state.daily.xp, 45);

        let (state, summary) = apply_chapter_read(&state, &ctx, TODAY, "linux-admin", "c2");
        let summary = summary.unwrap();
        // 25 XP + 20 XP d'objectif : la barre passe de 45 à 70
        assert_eq!(summary.xp, 45);
        assert_eq!(state.daily.xp, 90);
        assert!(summary
            .lines
            .iter()
            .any(|line| line.label == "Objectif du jour atteint"));

        let (state, summary) = apply_chapter_read(&state, &ctx, TODAY, "linux-admin", "c3");
        let summary = summary.unwrap();
        assert_eq!(summary.xp, 25);
        assert_eq!(state.daily.xp, 115);
    }

    #[test]
    fn streak_counts_consecutive_days_only() {
        let ctx = empty_ctx();
        let state = default_state("2026-11-27");
        let (state, _) = apply_chapter_read(&state, &ctx, "2026-11-27", "m", "c1");
        assert_eq!(state.streak, 1);

        let (state, _) = apply_chapter_read(&state, &ctx, "2026-11-28", "m", "c2");
        assert_eq!(state.streak, 2);
        assert_eq!(state.best_streak, 2);

        // Même jour : la série ne bouge pas
        let (state, _) = apply_chapter_read(&state, &ctx, "2026-11-28", "m", "c3");
        assert_eq!(state.streak, 2);

        // Saut de deux jours : retour à 1, record conservé
        let (state, _) = apply_chapter_read(&state, &ctx, "2026-12-01", "m", "c4");
        assert_eq!(state.streak, 1);
        assert_eq!(state.best_streak, 2);
        assert!(state.badges.contains_key("streak-3") == false);
    }

    #[test]
    fn three_days_streak_unlocks_the_badge() {
        let ctx = empty_ctx();
        let mut state = default_state("2026-11-27");
        for (day, chapter) in [
            ("2026-11-27", "c1"),
            ("2026-11-28", "c2"),
            ("2026-11-29", "c3"),
        ] {
            let (next, _) = apply_chapter_read(&state, &ctx, day, "m", chapter);
            state = next;
        }
        assert_eq!(state.streak, 3);
        assert!(state.badges.contains_key("streak-3"));
    }

    #[test]
    fn perfect_quiz_pays_the_bonus() {
        let ctx = empty_ctx();
        let state = default_state(TODAY);
        let input = quiz_input(5, 0, 60, 2);
        let (state, summary) = apply_quiz(&state, &ctx, TODAY, &input);

        assert!(summary
            .lines
            .iter()
            .any(|line| line.label == "Sans faute !" && line.xp == 30));
        assert_eq!(state.counters.quizzes, 1);
        assert_eq!(state.counters.perfect_quizzes, 1);
        assert_eq!(state.attempts.len(), 1);
        // 60 XP de réponses + 30 XP de bonus + 2 badges (20 chacun) + objectif du jour
        assert!(state.badges.contains_key("first-step"));
        assert!(state.badges.contains_key("perfect-1"));
        assert_eq!(summary.xp, 60 + 30 + 20 + 20 + 20);
        // Les mauvaises réponses sont planifiées, les bonnes sans historique non
        assert!(state.review.is_empty());
        assert_eq!(state.chapter_stats["bdd-oracle:c1"].answered, 5);
        assert_eq!(state.chapter_stats["bdd-oracle:c1"].correct, 5);
    }

    #[test]
    fn blitz_has_no_perfect_bonus_and_no_quiz_counter() {
        let ctx = empty_ctx();
        let state = default_state(TODAY);
        let mut input = quiz_input(8, 0, 80, 8);
        input.kind = AttemptKind::Blitz;
        let (state, summary) = apply_quiz(&state, &ctx, TODAY, &input);

        assert!(!summary.lines.iter().any(|line| line.label == "Sans faute !"));
        assert_eq!(state.counters.quizzes, 0);
        assert_eq!(state.counters.perfect_quizzes, 0);
        assert_eq!(state.counters.blitz_best, 8);
        assert_eq!(state.counters.max_combo, 8);
        assert!(state.badges.contains_key("combo-5"));
        assert!(state.badges.contains_key("blitz-10") == false);
    }

    #[test]
    fn wrong_answers_enter_the_review_queue() {
        let ctx = empty_ctx();
        let state = default_state(TODAY);
        let input = quiz_input(2, 1, 25, 2);
        let (state, _) = apply_quiz(&state, &ctx, TODAY, &input);

        let item = &state.review["bdd-oracle:w0"];
        assert_eq!(item.box_, 1);
        assert_eq!(item.ivl, Some(1));
        assert_eq!(item.due, "2026-11-30");
        assert_eq!(item.lapses, Some(1));
        assert_eq!(item.ease, Some(2.3));

        // Une erreur revient dès le lendemain, pas le jour même
        assert!(due_question_ids(&state, "bdd-oracle", TODAY).is_empty());
        assert_eq!(
            due_question_ids(&state, "bdd-oracle", "2026-11-30"),
            vec!["w0".to_string()]
        );
    }

    #[test]
    fn spaced_repetition_intervals_follow_sm2() {
        let first = ReviewItem {
            box_: 1,
            due: TODAY.into(),
            seen: 0,
            ivl: None,
            ease: None,
            lapses: None,
        };
        let step1 = promote(&first, TODAY).unwrap();
        assert_eq!(step1.ivl, Some(3));
        assert_eq!(step1.box_, 2);
        assert_eq!(step1.due, "2026-12-02");
        assert_eq!(step1.ease, Some(2.55));

        let step2 = promote(&step1, TODAY).unwrap();
        assert_eq!(step2.ivl, Some(7));
        assert_eq!(step2.box_, 3);

        let step3 = promote(&step2, TODAY).unwrap();
        // 7 * 2.65 = 18.55 → 19
        assert_eq!(step3.ivl, Some(19));
        assert_eq!(step3.box_, 5);

        // Intervalle long avec facilité maximale : l'élément sort de la file
        let mastered = ReviewItem {
            box_: 5,
            due: TODAY.into(),
            seen: 9,
            ivl: Some(21),
            ease: Some(3.0),
            lapses: Some(0),
        };
        assert!(promote(&mastered, TODAY).is_none());
    }

    #[test]
    fn demotion_floors_the_ease_factor() {
        let hard = ReviewItem {
            box_: 4,
            due: TODAY.into(),
            seen: 4,
            ivl: Some(14),
            ease: Some(1.35),
            lapses: Some(2),
        };
        let demoted = demote(Some(&hard), TODAY);
        assert_eq!(demoted.box_, 1);
        assert_eq!(demoted.ivl, Some(1));
        assert_eq!(demoted.ease, Some(1.3));
        assert_eq!(demoted.lapses, Some(3));
        assert_eq!(demoted.seen, 5);
        assert_eq!(demoted.due, "2026-11-30");

        // Sans historique : valeurs par défaut
        let fresh = demote(None, TODAY);
        assert_eq!(fresh.ease, Some(2.3));
        assert_eq!(fresh.seen, 1);
        assert_eq!(fresh.lapses, Some(1));
    }

    #[test]
    fn exam_rewards_first_attempt_then_improvement() {
        let ctx = empty_ctx();
        let state = default_state(TODAY);
        let input = ExamInput {
            module_id: "bdd-oracle".into(),
            n: 1,
            label: "Examen 1".into(),
            score: 14.0,
            max: 20.0,
        };
        let (state, summary) = apply_exam(&state, &ctx, TODAY, &input);
        // 14/20 * 200 = 140
        assert!(summary
            .lines
            .iter()
            .any(|line| line.label.starts_with("Première tentative") && line.xp == 140));
        assert_eq!(state.exam_best["bdd-oracle:1"].score, 14.0);
        assert_eq!(state.counters.exams, 1);
        assert!(state.badges.contains_key("exam-14"));

        // Deuxième tentative moins bonne : 10 XP de participation seulement
        let worse = ExamInput {
            score: 10.0,
            ..input.clone()
        };
        let (state, summary) = apply_exam(&state, &ctx, "2026-11-30", &worse);
        assert_eq!(summary.xp - summary.new_badges.len() as i64 * 20, 10);
        assert_eq!(state.exam_best["bdd-oracle:1"].score, 14.0);

        // Amélioration : 10 + (18 - 14) / 20 * 200 = 50
        let better = ExamInput {
            score: 18.0,
            ..input
        };
        let (state, summary) = apply_exam(&state, &ctx, "2026-12-01", &better);
        assert!(summary
            .lines
            .iter()
            .any(|line| line.label == "Progression sur ton meilleur score" && line.xp == 40));
        assert_eq!(state.exam_best["bdd-oracle:1"].score, 18.0);
        assert!(state.badges.contains_key("exam-16"));
    }

    #[test]
    fn cards_are_capped_and_scheduled() {
        let ctx = empty_ctx();
        let state = default_state(TODAY);
        let input = CardsInput {
            module_id: "bdd-oracle".into(),
            known: vec!["a".into(), "b".into(), "c".into()],
            unknown: vec!["d".into()],
        };
        let (state, summary) = apply_cards(&state, &ctx, TODAY, &input);
        assert_eq!(summary.xp, 6 + 20); // 3 cartes × 2 XP + badge « Premier pas »
        assert_eq!(state.counters.cards_known, 3);
        assert_eq!(state.review["bdd-oracle:fc:a"].box_, 2);
        assert_eq!(state.review["bdd-oracle:fc:a"].due, "2026-12-02");
        assert_eq!(state.review["bdd-oracle:fc:d"].box_, 1);
        // La carte ratée revient demain, les cartes connues dans 3 jours
        assert!(due_card_ids(&state, "bdd-oracle", TODAY).is_empty());
        assert_eq!(
            due_card_ids(&state, "bdd-oracle", "2026-11-30"),
            vec!["d".to_string()]
        );
        assert_eq!(known_card_ids(&state, "bdd-oracle").len(), 4);

        // Plafond : 25 cartes connues ne rapportent que 40 XP
        let many = CardsInput {
            module_id: "bdd-oracle".into(),
            known: (0..25).map(|i| format!("k{i}")).collect(),
            unknown: vec![],
        };
        let (_, summary) = apply_cards(&default_state(TODAY), &ctx, TODAY, &many);
        assert!(summary.xp <= 40 + 20);
    }

    fn formation(lessons: &[&str]) -> Formation {
        Formation {
            id: "f1".into(),
            module_id: "bdd-oracle".into(),
            title: "SQL de base".into(),
            lessons: lessons
                .iter()
                .map(|id| FormationLesson {
                    id: (*id).to_string(),
                    title: (*id).to_string(),
                    ..Default::default()
                })
                .collect(),
            ..Default::default()
        }
    }

    #[test]
    fn formation_lessons_and_completion_bonus() {
        let ctx = empty_ctx();
        let formation = formation(&["l1", "l2"]);
        let state = default_state(TODAY);

        let (state, summary) =
            apply_formation_lesson(&state, &ctx, TODAY, &formation, "l1");
        assert_eq!(summary.unwrap().xp, 20);
        assert_eq!(state.counters.formations, 0);

        let (state, summary) =
            apply_formation_lesson(&state, &ctx, TODAY, &formation, "l2");
        let summary = summary.unwrap();
        // 20 XP de leçon + 60 XP de formation + badge + objectif du jour
        assert!(summary
            .lines
            .iter()
            .any(|line| line.label.contains("terminée") && line.xp == 60));
        assert_eq!(summary.xp, 20 + 60 + 20 + 20);
        assert_eq!(state.counters.formations, 1);
        assert!(state.badges.contains_key("formation-1"));
        assert_eq!(state.formations["bdd-oracle:f1"].len(), 2);

        // Leçon inconnue ou déjà faite : aucun effet
        let (_, summary) = apply_formation_lesson(&state, &ctx, TODAY, &formation, "l9");
        assert!(summary.is_none());
        let (_, summary) = apply_formation_lesson(&state, &ctx, TODAY, &formation, "l1");
        assert!(summary.is_none());
    }

    #[test]
    fn quests_pay_once() {
        let ctx = empty_ctx();
        let quest = Quest {
            id: "q1".into(),
            module_id: "bdd-oracle".into(),
            title: "Sauver la base".into(),
            ..Default::default()
        };
        let state = default_state(TODAY);
        let (state, summary) = apply_quest(&state, &ctx, TODAY, &quest, 3);
        let summary = summary.unwrap();
        // 90 XP + badge « Premier contact » + objectif du jour
        assert_eq!(summary.xp, 90 + 20 + 20);
        assert!(summary
            .lines
            .iter()
            .any(|line| line.xp == 90 && line.label.contains("Sauver la base")));
        assert_eq!(state.quests_done("bdd-oracle").len(), 1);
        assert_eq!(state.counters.quests(), 1);
        assert!(state.badges.contains_key("quest-1"));

        let (_, summary) = apply_quest(&state, &ctx, TODAY, &quest, 3);
        assert!(summary.is_none());
    }

    #[test]
    fn levels_up_when_crossing_a_threshold() {
        let ctx = empty_ctx();
        let mut state = default_state(TODAY);
        state.xp = 40; // déjà niveau 2
        state.daily.xp = 40;
        let (state, summary) = apply_chapter_read(&state, &ctx, TODAY, "m", "c1");
        let summary = summary.unwrap();
        // 40 + 25 + badges éventuels
        assert!(state.xp >= 65);
        assert_eq!(summary.prev_level, 2);
        assert_eq!(summary.new_level, level_from_xp(state.xp));
    }

    #[test]
    fn normalizes_saved_state() {
        let raw = r#"{
            "filiere": "aip",
            "theme": "bordeaux",
            "xp": 120,
            "counters": { "quizzes": 2 }
        }"#;
        let state = normalize_state(raw);
        assert_eq!(state.filiere, Some(FiliereId::Aip));
        // Le thème est imposé par la filière, comme sur le web
        assert_eq!(state.theme, Theme::Violet);
        assert_eq!(state.xp, 120);
        assert_eq!(state.counters.quizzes, 2);
        assert_eq!(state.daily_goal, 50);

        // JSON invalide → état par défaut
        let broken = normalize_state("pas du json");
        assert!(is_fresh(&broken));

        // Filière inconnue → aucune filière
        let neutral = normalize_state(r#"{ "filiere": "XYZ" }"#);
        assert_eq!(neutral.filiere, None);
        assert_eq!(neutral.theme, Theme::Ciel);
    }

    #[test]
    fn normalization_keeps_every_readable_field() {
        let raw = r#"{
            "xp": "beaucoup",
            "streak": 5,
            "bestStreak": 11,
            "daily": { "date": "2026-11-28", "xp": "hier" },
            "dailyGoal": 80,
            "chaptersRead": { "linux-admin": ["c1", "c2"], "casse": "pas une liste" },
            "badges": { "first-step": "2026-11-01T10:00:00.000Z" },
            "review": {
                "linux-admin:q1": { "box": 2, "due": "2026-12-01" },
                "linux-admin:q2": { "box": "deux", "due": [] }
            },
            "examBest": { "linux-admin:1": { "score": 1.0, "max": 2.0 } },
            "counters": { "quizzes": "trois", "perfectQuizzes": 2, "quests": 4 },
            "filiere": "aip"
        }"#;
        let state = normalize_state(raw);

        // Les champs corrompus retombent sur leur valeur par défaut…
        assert_eq!(state.xp, 0);
        assert_eq!(state.daily.xp, 0);
        assert_eq!(state.counters.quizzes, 0);
        // …sans effacer tout ce qui était lisible.
        assert_eq!(state.streak, 5);
        assert_eq!(state.best_streak, 11);
        assert_eq!(state.daily.date, "2026-11-28");
        assert_eq!(state.chapters_read["linux-admin"].len(), 2);
        assert!(!state.chapters_read.contains_key("casse"));
        assert_eq!(state.badges.len(), 1);
        assert_eq!(state.review.len(), 1);
        assert_eq!(state.review["linux-admin:q1"].box_, 2);
        assert_eq!(state.exam_best["linux-admin:1"].score, 1.0);
        assert_eq!(state.counters.perfect_quizzes, 2);
        assert_eq!(state.counters.quests(), 4);
        assert_eq!(state.filiere, Some(FiliereId::Aip));
        assert_eq!(state.theme, Theme::Violet);
        // L'objectif du jour reste imposé comme sur le web.
        assert_eq!(state.daily_goal, 50);
    }

    #[test]
    fn normalization_skips_corrupt_attempts_only() {
        let raw = r#"{
            "attempts": [
                { "id": "a", "at": "2026-11-01T00:00:00Z", "moduleId": "m", "kind": "qcm", "label": "ok", "score": 1, "max": 2, "xp": 10 },
                { "id": "b", "kind": "nimporte-quoi" },
                42
            ]
        }"#;
        let state = normalize_state(raw);
        assert_eq!(state.attempts.len(), 1);
        assert_eq!(state.attempts[0].id, "a");

        // Une valeur racine qui n'est pas un objet donne l'état par défaut.
        assert!(is_fresh(&normalize_state("[1, 2, 3]")));
        assert!(is_fresh(&normalize_state("null")));
    }

    #[test]
    fn switching_filiere_switches_the_theme() {
        let state = default_state(TODAY);
        let aip = apply_set_filiere(&state, FiliereId::Aip);
        assert_eq!(aip.theme, Theme::Violet);
        let ari = apply_set_filiere(&state, FiliereId::Ari);
        assert_eq!(ari.theme, Theme::Ciel);
    }

    #[test]
    fn attempts_are_capped_at_300() {
        let ctx = empty_ctx();
        let mut state = default_state(TODAY);
        state.attempts = (0..300)
            .map(|i| Attempt {
                id: format!("old{i}"),
                at: "2026-01-01T00:00:00Z".into(),
                module_id: "m".into(),
                kind: AttemptKind::Qcm,
                label: "vieux".into(),
                score: 1.0,
                max: 2.0,
                xp: 5,
            })
            .collect();
        let input = quiz_input(1, 0, 10, 1);
        let (state, _) = apply_quiz(&state, &ctx, TODAY, &input);
        assert_eq!(state.attempts.len(), 300);
        assert_eq!(state.attempts.last().unwrap().label, "QCM chapitre 1");
    }

    #[test]
    fn badge_total_matches_the_catalogue() {
        assert_eq!(badge_progress_total(), BADGES.len());
    }
}
