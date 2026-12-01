//! Point d'entrée de l'application mobile Akademia.

mod api;
mod markdown;
mod routes;
mod screens;
mod state;

use akademia_core::types::UserState;
use akademia_ui::{Mode, Theme};
use dioxus::prelude::*;

use api::AuthUser;
use state::AppState;

use routes::Route;

const APP_CSS: Asset = asset!("/assets/css/app.css");

// Polices variables embarquées : mêmes familles que le site web
// (`@fontsource-variable/nunito`, `baloo-2`, `plus-jakarta-sans`, `jetbrains-mono`).
const NUNITO: Asset = asset!("/assets/fonts/nunito-latin-wght-normal.woff2");
const NUNITO_ITALIC: Asset = asset!("/assets/fonts/nunito-latin-wght-italic.woff2");
const BALOO: Asset = asset!("/assets/fonts/baloo-2-latin-wght-normal.woff2");
const JAKARTA: Asset = asset!("/assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2");
const JAKARTA_ITALIC: Asset = asset!("/assets/fonts/plus-jakarta-sans-latin-wght-italic.woff2");
const MONO: Asset = asset!("/assets/fonts/jetbrains-mono-latin-wght-normal.woff2");

/// Règles `@font-face` construites avec les URL résolues par le bundle.
fn font_face_css() -> String {
    let faces = [
        ("Nunito Variable", "normal", "200 1000", &NUNITO),
        ("Nunito Variable", "italic", "200 1000", &NUNITO_ITALIC),
        ("Baloo 2 Variable", "normal", "400 800", &BALOO),
        ("Plus Jakarta Sans Variable", "normal", "200 800", &JAKARTA),
        ("Plus Jakarta Sans Variable", "italic", "200 800", &JAKARTA_ITALIC),
        ("JetBrains Mono Variable", "normal", "100 800", &MONO),
    ];

    faces
        .iter()
        .map(|(family, style, weight, url)| {
            format!(
                "@font-face{{font-family:'{family}';font-style:{style};font-weight:{weight};\
                 font-display:swap;src:url('{url}') format('woff2-variations')}}"
            )
        })
        .collect()
}

fn main() {
    dioxus::launch(App);
}

#[component]
fn App() -> Element {
    let theme = use_signal(Theme::default);
    let mode = use_signal(Mode::default);
    let mut auth_user = use_signal(|| None::<AuthUser>);
    let mut user_state = use_signal(UserState::default);
    let mut ready = use_signal(|| false);
    let last_summary = use_signal(|| None::<akademia_core::types::Summary>);

    // Les écrans lisent le mode via le contexte : il reste partagé entre
    // routes, comme le thème sur le web.
    use_context_provider(|| mode);
    use_context_provider(|| AppState {
        auth_user,
        user_state,
        ready,
        last_summary,
    });

    // Reprise de session au démarrage : jeton persisté, file d'actions hors
    // ligne rejouée, puis progression la plus avancée (serveur ou local).
    use_effect(move || {
        spawn(async move {
            match api::restore_session().await {
                Some((user, state)) => {
                    auth_user.set(Some(user));
                    user_state.set(state);
                }
                None => {
                    if let Some(state) = api::load_cached_state().await {
                        user_state.set(state);
                    }
                }
            }
            ready.set(true);
        });
    });

    // Comme sur le web, le thème vit sur <html> : tout le document (body,
    // sélection, color-scheme) suit, pas seulement l'écran courant.
    use_effect(move || {
        let theme_slug = theme().slug();
        let mode_slug = mode().slug();
        document::eval(&format!(
            "const r = document.documentElement.dataset; r.theme = '{theme_slug}'; r.mode = '{mode_slug}';"
        ));
    });

    rsx! {
        document::Stylesheet { href: APP_CSS }
        document::Style { {font_face_css()} }
        div {
            class: "app-root",
            "data-theme": "{theme().slug()}",
            "data-mode": "{mode().slug()}",
            Router::<Route> {}
        }
    }
}
