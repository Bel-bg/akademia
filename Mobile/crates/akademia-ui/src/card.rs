use dioxus::prelude::*;

/// Carte blanche arrondie (`.card`).
#[component]
pub fn Card(#[props(default)] class: String, children: Element) -> Element {
    rsx! {
        div { class: "card {class}", {children} }
    }
}

/// Carte teintée sans ombre (`.card-soft`).
#[component]
pub fn CardSoft(#[props(default)] class: String, children: Element) -> Element {
    rsx! {
        div { class: "card-soft {class}", {children} }
    }
}

/// Titre de section, avec sous-titre optionnel.
#[component]
pub fn SectionTitle(title: String, #[props(default)] hint: Option<String>) -> Element {
    rsx! {
        div { class: "stack", style: "gap: 4px;",
            h2 { class: "h-display", style: "font-size: 20px;", "{title}" }
            if let Some(text) = hint {
                p { style: "margin: 0; font-size: 13px; font-weight: 600; color: rgb(var(--muted));", "{text}" }
            }
        }
    }
}
