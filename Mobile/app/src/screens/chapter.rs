//! Écran de lecture d'un chapitre.
//!
//! Reprend `frontend/src/pages/ChapterPage.tsx` : en-tête du chapitre, cours
//! Markdown rendu lisiblement, puis navigation précédent/suivant et retour au
//! module. Le contenu vient de `frontend/content` via `akademia-content`.

use akademia_ui::{Button, ButtonVariant, Card, Mode};
use dioxus::prelude::*;

use super::{chapter_sequence, ChapterRow};
use crate::markdown::{outline, Markdown, Section};
use crate::routes::Route;

/// Chapitre introuvable (module ou identifiant inconnu).
fn not_found(message: &str) -> Element {
    rsx! {
        div { class: "app-shell",
            Link { to: Route::ModulesScreen {}, class: "btn btn-soft btn-sm", "← Modules" }
            Card {
                h1 { class: "h-display", style: "font-size: 24px;", "Chapitre introuvable" }
                p {
                    style: "margin: 8px 0 0; font-size: 14px; font-weight: 600; color: rgb(var(--muted));",
                    "{message}"
                }
            }
        }
    }
}

/// Lecture d'un chapitre (`/module/:id/chapitre/:chapter_id`).
#[component]
pub fn ChapterScreen(id: String, chapter_id: String) -> Element {
    let mut mode = use_context::<Signal<Mode>>();
    let is_dark = mode() == Mode::Dark;

    // Le routeur réutilise cet écran d'un chapitre à l'autre : on revient en
    // haut de page à chaque rendu (un chapitre peut faire 20 000 px de haut).
    document::eval("window.scrollTo(0, 0);");

    let Some(module) = akademia_content::module(&id) else {
        return not_found("Ce module n'existe pas ou n'est plus publié.");
    };

    let Some(chapter) = module
        .chapters()
        .iter()
        .find(|chapter| chapter.id == chapter_id)
    else {
        return not_found("Ce chapitre n'existe pas ou a été déplacé.");
    };

    let Some(text) = module.chapter_content(&chapter.id) else {
        return not_found("Le texte de ce chapitre est introuvable.");
    };

    let meta = module.meta();
    let sections = outline(text);
    let mut toc_open = use_signal(|| false);
    // Dernière ancre demandée par le sommaire, traitée après le rendu : un
    // `document::eval` lancé depuis un gestionnaire de clic n'est pas exécuté.
    let jump = use_signal(|| (String::new(), 0usize));
    use_effect(move || {
        let (id, _) = jump();
        if !id.is_empty() {
            document::eval(&scroll_to(&id));
        }
    });
    let sequence = chapter_sequence(module);
    let position = sequence.iter().position(|row| row.id == chapter.id);
    let previous = position.and_then(|index| index.checked_sub(1)).and_then(|index| sequence.get(index));
    let next = position.and_then(|index| sequence.get(index + 1));
    let total = sequence.len();

    rsx! {
        div { class: "app-shell",

            header { class: "row", style: "justify-content: space-between; gap: 10px;",
                Link {
                    to: Route::ModuleDetailScreen { id: id.clone() },
                    class: "btn btn-soft btn-sm btn-back",
                    title: "{meta.title}",
                    span { class: "btn-back-label", "← {meta.title}" }
                }
                Button {
                    variant: ButtonVariant::Soft,
                    small: true,
                    onclick: move |_| mode.set(mode().toggled()),
                    if is_dark { "☀️" } else { "🌙" }
                }
            }

            Card {
                div { class: "stack", style: "gap: 6px;",
                    span {
                        class: "chapter-pill",
                        style: "background: {meta.color};",
                        "Chapitre {chapter.number} · {chapter.minutes} min"
                    }
                    h1 {
                        class: "h-display",
                        style: "font-size: 24px; margin: 0; line-height: 1.2;",
                        "{chapter.title}"
                    }
                    p { class: "module-meta", style: "margin: 0;", "{chapter.summary}" }
                    span { class: "reader-count", "{position.unwrap_or(0) + 1} / {total}" }
                }
            }

            // Sommaire interne : les chapitres font parfois plus de 20 000 px.
            if sections.len() > 2 {
                nav { class: "card toc-card",
                    button {
                        class: "toc-toggle",
                        r#type: "button",
                        aria_expanded: if toc_open() { "true" } else { "false" },
                        onclick: move |_| toc_open.set(!toc_open()),
                        span { class: "toc-label", "Dans ce chapitre" }
                        span { class: "toc-count", "{sections.len()} sections" }
                        span { class: "toc-chevron", if toc_open() { "▴" } else { "▾" } }
                    }
                    if toc_open() {
                        ol { class: "toc-list",
                            for section in sections.iter() {
                                TocItem {
                                    key: "{section.id}",
                                    section: section.clone(),
                                    jump,
                                }
                            }
                        }
                    }
                }
            }

            article { class: "card prose-card",
                Markdown { text: text.to_string() }
            }

            nav { class: "chapter-nav",
                match previous {
                    Some(row) => rsx! {
                        ChapterLink { id: id.clone(), row: row.clone(), direction: "prev" }
                    },
                    None => rsx! {
                        span {}
                    },
                }
                match next {
                    Some(row) => rsx! {
                        ChapterLink { id: id.clone(), row: row.clone(), direction: "next" }
                    },
                    None => rsx! {
                        span {}
                    },
                }
            }

            Link {
                to: Route::ModuleDetailScreen { id: id.clone() },
                class: "btn btn-soft",
                style: "justify-content: center; width: 100%;",
                "Retour au module"
            }
        }
    }
}

/// Entrée du sommaire : un titre `h2`/`h3` et son ancre.
#[component]
fn TocItem(section: Section, jump: Signal<(String, usize)>) -> Element {
    let target = section.id.clone();

    rsx! {
        li { class: if section.level >= 3 { "is-h3" } else { "" },
            a {
                href: "#{section.id}",
                // Le défilement est fait à la main : une ancre native empile
                // une entrée d'historique par titre, et le retour du téléphone
                // remonterait le chapitre au lieu de revenir au module.
                onclick: move |event| {
                    event.prevent_default();
                    let (_, count) = jump();
                    jump.set((target.clone(), count + 1));
                },
                "{section.text}"
            }
        }
    }
}

/// Défile jusqu'au titre visé (à `scroll-margin-top` du bord haut) sans
/// empiler d'entrée d'historique.
fn scroll_to(id: &str) -> String {
    let hash = format!("#{id}");
    format!(
        "const t = document.getElementById({id:?});\
         if (t) t.scrollIntoView({{block: 'start'}});\
         history.replaceState(null, null, {hash:?});"
    )
}

/// Carte de navigation vers le chapitre précédent ou suivant.
#[component]
fn ChapterLink(id: String, row: ChapterRow, direction: &'static str) -> Element {
    let label = if direction == "prev" {
        "← Précédent"
    } else {
        "Suivant →"
    };

    rsx! {
        Link {
            to: Route::ChapterScreen { id: id, chapter_id: row.id.clone() },
            class: "card chapter-nav-card is-{direction}",
            span { class: "chapter-nav-dir", "{label}" }
            span { class: "chapter-nav-title", "{row.number} {row.title}" }
        }
    }
}
