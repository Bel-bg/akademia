use dioxus::prelude::*;

/// Variantes de bouton du web (`frontend/src/index.css`).
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum ButtonVariant {
    /// Action principale (couleur `--cta`).
    #[default]
    Primary,
    /// Action de marque (`--brand`).
    Brand,
    /// Action secondaire sur fond doux.
    Soft,
    /// Action contrastée (`--ink`).
    Dark,
    /// Action discrète, sans fond.
    Ghost,
    /// Validation / succès.
    Good,
}

impl ButtonVariant {
    /// Classe CSS associée.
    pub const fn class(self) -> &'static str {
        match self {
            ButtonVariant::Primary => "btn-primary",
            ButtonVariant::Brand => "btn-brand",
            ButtonVariant::Soft => "btn-soft",
            ButtonVariant::Dark => "btn-dark",
            ButtonVariant::Ghost => "btn-ghost",
            ButtonVariant::Good => "btn-good",
        }
    }
}

/// Bouton en relief, avec zone tactile d'au moins 46 px.
#[component]
pub fn Button(
    #[props(default)] variant: ButtonVariant,
    #[props(default)] large: bool,
    #[props(default)] small: bool,
    #[props(default)] block: bool,
    #[props(default)] disabled: bool,
    #[props(default)] onclick: EventHandler<MouseEvent>,
    children: Element,
) -> Element {
    let mut class = String::from("btn ");
    class.push_str(variant.class());
    if large {
        class.push_str(" btn-lg");
    }
    if small {
        class.push_str(" btn-sm");
    }
    if block {
        class.push_str(" btn-block");
    }

    rsx! {
        button {
            class: "{class}",
            disabled: disabled,
            onclick: move |event| onclick.call(event),
            {children}
        }
    }
}
