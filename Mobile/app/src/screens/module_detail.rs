//! Écran de détail d'un module : en-tête et parcours de chapitres.
//!
//! Reprend `frontend/src/pages/ModulePage.tsx` (onglet « Cours ») : bannière
//! du module, puis chapitres regroupés par partie, dans l'ordre du programme.
//! Chaque chapitre ouvre son écran de lecture.

use akademia_ui::{Button, ButtonVariant, Card, Chip, ChipTone, Mode, SectionTitle};
use dioxus::prelude::*;

use super::{count_label, hours_label, parts_of};
use crate::routes::Route;
use crate::state::AppState;

/// Détail d'un module (`/module/:id`).
#[component]
pub fn ModuleDetailScreen(id: String) -> Element {
    let mut mode = use_context::<Signal<Mode>>();
    let app = use_context::<AppState>();
    let is_dark = mode() == Mode::Dark;
    let read_chapters = app.state().chapters_read;

    let Some(module) = akademia_content::module(&id) else {
        return rsx! {
            div { class: "app-shell",
                Link { to: Route::ModulesScreen {}, class: "btn btn-soft btn-sm", style: "align-self: flex-start;", "← Retour" }
                Card {
                    h1 { class: "h-display", style: "font-size: 24px;", "Module introuvable" }
                    p { style: "margin: 8px 0 0; font-size: 14px; font-weight: 600; color: rgb(var(--muted));",
                        "Ce module n'existe pas ou n'est plus publié."
                    }
                }
            }
        };
    };

    let meta = module.meta();
    let parts = parts_of(module);
    let total: usize = parts.iter().map(|part| part.chapters.len()).sum();
    let minutes: u32 = parts
        .iter()
        .flat_map(|part| part.chapters.iter())
        .map(|chapter| chapter.minutes)
        .sum();

    rsx! {
        div { class: "app-shell",

            header { class: "row", style: "justify-content: space-between;",
                Link { to: Route::ModulesScreen {}, class: "btn btn-soft btn-sm", "← Modules" }
                Button {
                    variant: ButtonVariant::Soft,
                    small: true,
                    onclick: move |_| mode.set(mode().toggled()),
                    if is_dark { "☀️ Clair" } else { "🌙 Sombre" }
                }
            }

            Card {
                div { class: "row", style: "align-items: flex-start; gap: 16px;",
                    div {
                        class: "module-badge is-lg",
                        style: "background: {meta.color}26;",
                        span { style: "font-size: 36px; line-height: 1;", "{meta.emoji}" }
                    }
                    div { class: "stack", style: "gap: 6px; flex: 1; min-width: 0;",
                        div { class: "row row-wrap", style: "gap: 6px;",
                            Chip { tone: ChipTone::Accent, "{meta.level}" }
                            Chip { "{hours_label(meta.estimated_hours)}" }
                        }
                        h1 {
                            class: "h-display",
                            style: "font-size: 26px; margin: 0; line-height: 1.2;",
                            "{meta.title}"
                        }
                        p { class: "module-meta", style: "margin: 0;", "{meta.subtitle}" }
                    }
                }

                p {
                    style: "margin: 14px 0 0; font-size: 13.5px; font-weight: 600; color: rgb(var(--muted));",
                    "{meta.description}"
                }

                div { class: "row row-wrap", style: "gap: 6px; margin-top: 14px;",
                    Chip { "{count_label(meta.chapter_count(), \"chapitre\", \"chapitres\")}" }
                    if !module.formations().is_empty() {
                        Chip { "{count_label(module.formations().len(), \"formation\", \"formations\")}" }
                    }
                    if !module.quests().is_empty() {
                        Chip { "{count_label(module.quests().len(), \"quête\", \"quêtes\")}" }
                    }
                    if !module.exams().is_empty() {
                        Chip { "{count_label(module.exams().len(), \"examen\", \"examens\")}" }
                    }
                }
            }

            section { class: "stack", style: "gap: 14px;",
                SectionTitle {
                    title: "Parcours du cours",
                    hint: Some(format!(
                        "{} · {minutes} min de lecture",
                        count_label(total, "chapitre", "chapitres")
                    )),
                }

                for part in parts {
                    div { class: "stack", style: "gap: 8px;",
                        h3 { class: "part-title", "{part.title}" }
                        for chapter in part.chapters {
                            Link {
                                key: "{chapter.id}",
                                to: Route::ChapterScreen { id: id.clone(), chapter_id: chapter.id.clone() },
                                class: "card chapter-row",
                                span { class: "chapter-num", "{chapter.number}" }
                                div { class: "stack", style: "gap: 2px; flex: 1; min-width: 0;",
                                    div { class: "chapter-title", "{chapter.title}" }
                                    div { class: "chapter-summary", "{chapter.summary}" }
                                }
                                if read_chapters
                                    .get(&id)
                                    .map(|read| read.iter().any(|read_id| read_id == &chapter.id))
                                    .unwrap_or(false)
                                {
                                    span { class: "chapter-minutes", style: "color: #16a34a;", "✓ lu" }
                                } else {
                                    span { class: "chapter-minutes", "{chapter.minutes} min" }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
