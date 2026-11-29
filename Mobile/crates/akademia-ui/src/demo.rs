use dioxus::prelude::*;

use crate::{Button, ButtonVariant, Card, Chip, ChipTone, Mode, ProgressBar, SectionTitle, StatTile, Theme};

/// Couleurs de base exposées par le design system.
const SWATCHES: [(&str, &str); 12] = [
    ("brand", "--brand"),
    ("brand deep", "--brand-deep"),
    ("cta", "--cta"),
    ("accent", "--accent"),
    ("gold", "--gold"),
    ("good", "--good"),
    ("bad", "--bad"),
    ("ink", "--ink"),
    ("muted", "--muted"),
    ("line", "--line"),
    ("soft", "--soft"),
    ("night", "--night"),
];

/// Écran de démonstration du design system (phase 0).
///
/// Permet de vérifier sur appareil : les 9 thèmes, le mode sombre, la
/// typographie embarquée, les niveaux de boutons, les cartes et les jauges.
#[component]
pub fn DesignSystemDemo(theme: Signal<Theme>, mode: Signal<Mode>) -> Element {
    let mut theme = theme;
    let mut mode = mode;
    let mut progress = use_signal(|| 0.42_f64);

    let theme_slug = theme().slug();
    let mode_slug = mode().slug();
    let is_dark = mode() == Mode::Dark;

    rsx! {
        div {
            class: "app-root",
            "data-theme": "{theme_slug}",
            "data-mode": "{mode_slug}",
            div { class: "app-shell",

                // ---------- En-tête ----------
                header { class: "stack", style: "gap: 6px;",
                    div { class: "row", style: "justify-content: space-between;",
                        span { class: "chip", "Phase 0 · design system" }
                        Button {
                            variant: ButtonVariant::Soft,
                            small: true,
                            onclick: move |_| mode.set(mode().toggled()),
                            if is_dark { "☀️ Clair" } else { "🌙 Sombre" }
                        }
                    }
                    h1 { class: "h-display", style: "font-size: 30px; margin-top: 6px;", "Akademia" }
                    p {
                        style: "margin: 0; font-size: 14px; font-weight: 600; color: rgb(var(--muted));",
                        "Design system mobile — tokens, typographie et composants du site."
                    }
                }

                // ---------- Thèmes ----------
                section { class: "stack",
                    SectionTitle { title: "Thèmes", hint: "9 palettes du web, chacune avec son mode sombre." }
                    div { class: "scroll-x",
                        for candidate in Theme::ALL {
                            button {
                                key: "{candidate.slug()}",
                                class: if theme() == candidate { "chip chip-selectable is-active" } else { "chip chip-selectable" },
                                onclick: move |_| theme.set(candidate),
                                "{candidate.label()}"
                            }
                        }
                    }
                }

                // ---------- Tokens ----------
                section { class: "stack",
                    SectionTitle { title: "Tokens couleur", hint: "Variables CSS consommées via rgb(var(--token))." }
                    div {
                        style: "display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;",
                        for (name, token) in SWATCHES {
                            div { key: "{name}", class: "stack", style: "gap: 6px;",
                                div {
                                    style: "height: 46px; border-radius: 16px; border: 1px solid rgb(var(--line) / 0.7); background: rgb(var({token}));",
                                }
                                span { style: "font-size: 11px; font-weight: 800; color: rgb(var(--muted));", "{name}" }
                            }
                        }
                    }
                }

                // ---------- Typographie ----------
                section { class: "stack",
                    SectionTitle { title: "Typographie" }
                    Card {
                        div { class: "stack", style: "gap: 10px;",
                            div { class: "h-display", style: "font-size: 26px;", "Baloo 2 — titres" }
                            div { style: "font-family: 'Nunito Variable'; font-size: 15px; line-height: 1.6;",
                                "Nunito — texte courant. Les mêmes familles que le site, embarquées en woff2 variables."
                            }
                            div { style: "font-family: 'JetBrains Mono Variable'; font-size: 13px; color: rgb(var(--brand));",
                                "SELECT * FROM chapters WHERE module = 'bdd-oracle';"
                            }
                            div { style: "font-family: 'Plus Jakarta Sans Variable'; font-size: 13px; color: rgb(var(--muted));",
                                "Plus Jakarta Sans — libellés secondaires."
                            }
                        }
                    }
                }

                // ---------- Boutons ----------
                section { class: "stack",
                    SectionTitle { title: "Boutons", hint: "Relief 3D au repos, enfoncement au toucher." }
                    Card {
                        div { class: "stack",
                            Button { variant: ButtonVariant::Primary, block: true, "Commencer la leçon" }
                            div { class: "row row-wrap",
                                Button { variant: ButtonVariant::Brand, onclick: move |_| progress.set((progress() + 0.1).min(1.0)), "Brand" }
                                Button { variant: ButtonVariant::Soft, onclick: move |_| progress.set((progress() - 0.1).max(0.0)), "Soft" }
                                Button { variant: ButtonVariant::Dark, "Dark" }
                                Button { variant: ButtonVariant::Good, "Good" }
                                Button { variant: ButtonVariant::Ghost, "Ghost" }
                            }
                            div { class: "row row-wrap",
                                Button { variant: ButtonVariant::Primary, small: true, "Petit" }
                                Button { variant: ButtonVariant::Primary, large: true, "Grand (54 px)" }
                                Button { variant: ButtonVariant::Primary, disabled: true, "Désactivé" }
                            }
                        }
                    }
                }

                // ---------- Cartes, puces, jauges ----------
                section { class: "stack",
                    SectionTitle { title: "Cartes & progression" }
                    Card {
                        div { class: "stack",
                            div { class: "row", style: "justify-content: space-between;",
                                div { class: "stack", style: "gap: 2px;",
                                    span { style: "font-size: 12px; font-weight: 800; color: rgb(var(--muted)); text-transform: uppercase;", "Module" }
                                    span { class: "h-display", style: "font-size: 18px;", "BDD Oracle" }
                                }
                                Chip { tone: ChipTone::Good, "9 chapitres" }
                            }
                            div { class: "row row-wrap",
                                Chip { tone: ChipTone::Accent, "Série 7 j" }
                                Chip { "Niveau 4" }
                                Chip { tone: ChipTone::Bad, "Examen" }
                            }
                            ProgressBar { value: progress(), label: Some("Progression du module".to_string()) }
                            div { class: "row", style: "gap: 12px;",
                                StatTile { value: "1 240".to_string(), label: "XP total" }
                                StatTile { value: "7".to_string(), label: "Jours d'affilée", hint: Some("Record 12".to_string()) }
                            }
                        }
                    }
                }

                footer {
                    style: "text-align: center; font-size: 11px; font-weight: 700; color: rgb(var(--muted)); padding-top: 8px;",
                    "Akademia Mobile · Dioxus 0.7 · rendu natif WebView"
                }
            }
        }
    }
}
