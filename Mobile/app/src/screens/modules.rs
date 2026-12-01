//! Écran d'accueil : liste des modules universitaires.
//!
//! Première étape de l'interface : le contenu vient intégralement de
//! `akademia-content` (aucune donnée en dur), la présentation du design system
//! (`akademia-ui`). Chaque carte ouvre le détail du module.

use akademia_content::Module;
use akademia_core::gamification::{level_progress, tier_for};
use akademia_ui::{Button, ButtonVariant, Chip, ChipTone, Mode, ProgressBar, SectionTitle};
use dioxus::prelude::*;

use super::{count_label, hours_label};
use crate::routes::Route;
use crate::state::AppState;

/// Données d'une carte, copiées du registre pour l'affichage.
///
/// Dioxus exige des props `Clone + PartialEq` : on matérialise donc les
/// quelques champs affichés plutôt que de capturer `&'static Module`.
#[derive(Clone, PartialEq)]
struct ModuleCard {
    id: &'static str,
    title: String,
    subtitle: String,
    description: String,
    emoji: String,
    color: String,
    level: String,
    hours: f64,
    chapters: usize,
    formations: usize,
    quests: usize,
    exams: usize,
}

impl ModuleCard {
    fn read(module: &Module) -> Self {
        let meta = module.meta();
        Self {
            id: module.id(),
            title: meta.title.clone(),
            subtitle: meta.subtitle.clone(),
            description: meta.description.clone(),
            emoji: meta.emoji.clone(),
            color: meta.color.clone(),
            level: meta.level.clone(),
            hours: meta.estimated_hours,
            chapters: meta.chapter_count(),
            formations: module.formations().len(),
            quests: module.quests().len(),
            exams: module.exams().len(),
        }
    }

    /// Ligne « ~12 h · 9 chapitres » sous le titre.
    fn meta_line(&self) -> String {
        format!(
            "{} · {}",
            hours_label(self.hours),
            count_label(self.chapters, "chapitre", "chapitres")
        )
    }
}

/// Liste des modules, avec bascule clair/sombre.
#[component]
pub fn ModulesScreen() -> Element {
    let mut mode = use_context::<Signal<Mode>>();
    let app = use_context::<AppState>();
    let cards: Vec<ModuleCard> = akademia_content::modules()
        .into_iter()
        .map(ModuleCard::read)
        .collect();
    let chapters: usize = cards.iter().map(|card| card.chapters).sum();
    let is_dark = mode() == Mode::Dark;
    let state = app.state();
    let xp = state.xp;
    let progress = level_progress(xp);
    let tier = tier_for(progress.level);
    let daily_ratio = if state.daily_goal > 0 {
        state.daily.xp as f64 / state.daily_goal as f64
    } else {
        0.0
    };

    rsx! {
        div { class: "app-shell",

            header { class: "stack", style: "gap: 6px;",
                div { class: "row", style: "justify-content: space-between; flex-wrap: wrap; gap: 8px;",
                    span { class: "chip", "Parcours" }
                    div { class: "row", style: "gap: 8px; align-items: center;",
                        if app.is_logged_in() {
                            span { class: "chip", "Niv. {progress.level} · {xp} XP" }
                            span { class: "chip", "{state.streak} j 🔥" }
                            Link {
                                to: Route::AuthScreen {},
                                class: "btn btn-soft btn-sm",
                                "{app.user().map(|user| user.username).unwrap_or_default()}"
                            }
                        } else {
                            Link { to: Route::AuthScreen {}, class: "btn btn-primary btn-sm", "Se connecter" }
                        }
                        Button {
                            variant: ButtonVariant::Soft,
                            small: true,
                            onclick: move |_| mode.set(mode().toggled()),
                            if is_dark { "☀️ Clair" } else { "🌙 Sombre" }
                        }
                    }
                }
                h1 {
                    class: "h-display",
                    style: "font-size: 30px; margin: 6px 0 0;",
                    "Modules universitaires"
                }
                p {
                    style: "margin: 0; font-size: 14px; font-weight: 600; color: rgb(var(--muted));",
                    "Lis le cours, lance un QCM, un défi éclair ou une épreuve."
                }
                div { class: "row row-wrap", style: "gap: 6px; margin-top: 4px;",
                    Chip { tone: ChipTone::Accent, "{tier.name}" }
                    Chip { "Objectif du jour · {state.daily.xp} / {state.daily_goal} XP" }
                    Chip { "{state.total_chapters_read()} chapitres lus" }
                }
                ProgressBar { value: progress.ratio }
                if state.daily.xp < state.daily_goal {
                    p {
                        style: "margin: 0; font-size: 12px; font-weight: 700; color: rgb(var(--muted));",
                        "Encore {state.daily_goal - state.daily.xp} XP pour l'objectif du jour."
                    }
                }
            }

            section { class: "stack",
                SectionTitle {
                    title: "Mes modules",
                    hint: Some(format!(
                        "{} modules · {}",
                        cards.len(),
                        count_label(chapters, "chapitre", "chapitres")
                    )),
                }

                for card in cards {
                    ModuleCardView { key: "{card.id}", card: card.clone() }
                }

                div { class: "card-soft", style: "padding: 12px 14px;",
                    ProgressBar {
                        value: daily_ratio.clamp(0.0, 1.0),
                        label: "Progression du jour"
                    }
                }
            }

            footer {
                style: "text-align: center; font-size: 11px; font-weight: 700; color: rgb(var(--muted)); padding-top: 8px;",
                "Akademia Mobile · contenu embarqué hors ligne"
            }
        }
    }
}

/// Carte d'un module : identité, résumé, volumes de contenu, accès au détail.
#[component]
fn ModuleCardView(card: ModuleCard) -> Element {
    rsx! {
        Link {
            to: Route::ModuleDetailScreen { id: card.id.to_string() },
            class: "card module-card",

            div { class: "row", style: "align-items: flex-start; gap: 14px;",
                div {
                    class: "module-badge",
                    style: "background: {card.color}26;",
                    span { style: "font-size: 28px; line-height: 1;", "{card.emoji}" }
                }
                div { class: "stack", style: "gap: 4px; flex: 1; min-width: 0; align-items: flex-start;",
                    Chip { tone: ChipTone::Accent, "{card.level}" }
                    h2 {
                        class: "h-display",
                        style: "font-size: 20px; margin: 0; line-height: 1.25;",
                        "{card.title}"
                    }
                    p { class: "module-meta", style: "margin: 0;", "{card.meta_line()}" }
                    p { class: "module-meta", style: "margin: 0;", "{card.subtitle}" }
                }
            }

            p {
                style: "margin: 12px 0 0; font-size: 13.5px; font-weight: 600; color: rgb(var(--muted));",
                "{card.description}"
            }

            div { class: "row row-wrap", style: "gap: 6px; margin-top: 12px;",
                if card.formations > 0 {
                    Chip { "{count_label(card.formations, \"formation\", \"formations\")}" }
                }
                if card.quests > 0 {
                    Chip { "{count_label(card.quests, \"quête\", \"quêtes\")}" }
                }
                if card.exams > 0 {
                    Chip { "{count_label(card.exams, \"examen\", \"examens\")}" }
                }
            }

            div { class: "card-cta",
                span { "Ouvrir le parcours" }
                span { "→" }
            }
        }
    }
}
