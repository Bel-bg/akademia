use dioxus::prelude::*;

/// Teinte d'une puce.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum ChipTone {
    #[default]
    Neutral,
    Good,
    Bad,
    Accent,
}

impl ChipTone {
    const fn class(self) -> &'static str {
        match self {
            ChipTone::Neutral => "",
            ChipTone::Good => "pill-good",
            ChipTone::Bad => "pill-bad",
            ChipTone::Accent => "pill-accent",
        }
    }
}

/// Puce / pastille. Rend un `<button>` si `onclick` est fourni, sinon un `<span>`.
#[component]
pub fn Chip(
    #[props(default)] tone: ChipTone,
    #[props(default)] active: bool,
    #[props(default)] onclick: Option<EventHandler<MouseEvent>>,
    children: Element,
) -> Element {
    let mut class = String::from("chip");
    let tone_class = tone.class();
    if !tone_class.is_empty() {
        class.push(' ');
        class.push_str(tone_class);
    }
    if onclick.is_some() {
        class.push_str(" chip-selectable");
    }
    if active {
        class.push_str(" is-active");
    }

    match onclick {
        Some(handler) => rsx! {
            button {
                class: "{class}",
                onclick: move |event| handler.call(event),
                {children}
            }
        },
        None => rsx! {
            span { class: "{class}", {children} }
        },
    }
}

/// Barre de progression `0.0..=1.0`.
#[component]
pub fn ProgressBar(value: f64, #[props(default)] label: Option<String>) -> Element {
    let ratio = value.clamp(0.0, 1.0);
    let pct = (ratio * 100.0).round();

    rsx! {
        div { class: "stack", style: "gap: 6px;",
            if let Some(text) = label {
                div {
                    style: "display: flex; justify-content: space-between; font-size: 12px; font-weight: 800; color: rgb(var(--muted));",
                    span { "{text}" }
                    span { "{pct:.0} %" }
                }
            }
            div {
                class: "progress",
                role: "progressbar",
                "aria-valuenow": "{pct:.0}",
                "aria-valuemin": "0",
                "aria-valuemax": "100",
                div { class: "progress-fill", style: "width: {pct:.0}%;" }
            }
        }
    }
}

/// Tuile de statistique (XP, streak, série…).
#[component]
pub fn StatTile(value: String, label: String, #[props(default)] hint: Option<String>) -> Element {
    rsx! {
        div { class: "card-soft", style: "padding: 14px; flex: 1; min-width: 0;",
            div { class: "h-display", style: "font-size: 24px;", "{value}" }
            div { style: "font-size: 12px; font-weight: 700; color: rgb(var(--muted)); margin-top: 2px;", "{label}" }
            if let Some(text) = hint {
                div { class: "chip pill-accent", style: "margin-top: 8px;", "{text}" }
            }
        }
    }
}
