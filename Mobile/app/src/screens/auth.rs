//! Connexion, inscription et compte, branchés sur le backend Express.
//!
//! Même contrat que `frontend/src/state/AuthContext.tsx` : `/api/auth/signin`,
//! `/api/auth/signup`, `/api/me` et `/api/progress`, avec le jeton conservé
//! dans la webview. L'écran montre aussi l'état de progression (XP, niveau,
//! série, objectif du jour), qui vient de `/api/progress`.

use akademia_core::gamification::{level_progress, tier_for};
use akademia_ui::{Button, ButtonVariant, Card, Chip, ChipTone, Mode, ProgressBar, StatTile};
use dioxus::prelude::*;

use crate::api;
use crate::routes::Route;
use crate::state::AppState;

const PROGRAMMES: [(&str, &str); 8] = [
    ("IG", "IG · Informatique de gestion"),
    ("GRH", "GRH · Gestion des ressources humaines"),
    ("GBA", "GBA · Gestion des banques et assurances"),
    ("GFC", "GFC · Gestion financière et comptable"),
    ("GTL", "GTL · Gestion des transports et logistique"),
    ("GC", "GC · Génie civil"),
    ("PLAN", "PLAN · Planification"),
    ("STAT", "STAT · Statistiques"),
];

#[component]
pub fn AuthScreen() -> Element {
    let mut mode = use_context::<Signal<Mode>>();
    let app = use_context::<AppState>();
    let nav = use_navigator();

    let mut is_signup = use_signal(|| false);
    let mut email = use_signal(String::new);
    let mut password = use_signal(String::new);
    let mut username = use_signal(String::new);
    let mut programme = use_signal(|| "IG".to_string());
    let mut annee = use_signal(|| 3u8);
    let mut filiere = use_signal(|| "Aucune".to_string());
    let mut error = use_signal(|| None::<String>);
    let busy = use_signal(|| false);

    let is_dark = mode() == Mode::Dark;

    let submit = move |_| {
        let email_value = email().trim().to_string();
        let password_value = password().clone();
        let signup_mode = is_signup();
        let username_value = username().trim().to_string();
        let programme_value = programme().clone();
        let annee_value = annee();
        let filiere_value = filiere().clone();
        let mut app = app;
        let mut error = error;
        let mut busy = busy;
        let nav = nav.clone();

        if email_value.is_empty() || password_value.is_empty() {
            error.set(Some("Renseigne ton e-mail et ton mot de passe.".to_string()));
            return;
        }
        if signup_mode && username_value.is_empty() {
            error.set(Some("Choisis un pseudo.".to_string()));
            return;
        }

        spawn(async move {
            busy.set(true);
            error.set(None);
            let result = if signup_mode {
                // La spécialité ARI/AIP ne concerne que la 3ᵉ année d'IG.
                let specialty = if programme_value == "IG"
                    && annee_value == 3
                    && filiere_value != "Aucune"
                {
                    Some(filiere_value.as_str())
                } else {
                    None
                };
                api::signup(
                    &email_value,
                    &password_value,
                    &username_value,
                    &programme_value,
                    annee_value,
                    specialty,
                )
                .await
            } else {
                api::signin(&email_value, &password_value).await
            };
            busy.set(false);

            match result {
                Ok(response) => {
                    if response.token.is_none() {
                        error.set(Some(
                            "Compte créé. Confirme ton e-mail (lien reçu par courriel) avant de te connecter."
                                .to_string(),
                        ));
                        is_signup.set(false);
                        return;
                    }
                    let user = response.user.clone();
                    let initial = response
                        .state
                        .as_ref()
                        .map(akademia_core::progress::normalize_state_value)
                        .unwrap_or_default();
                    (app.auth_user).set(Some(user));
                    (app.user_state).set(initial);
                    // Rejoue les actions hors ligne et récupère la progression
                    // la plus avancée entre serveur et appareil.
                    let state = api::refresh_progress()
                        .await
                        .unwrap_or_else(|| app.state());
                    (app.user_state).set(state);
                    (app.last_summary).set(None);
                    nav.push(Route::ModulesScreen {});
                }
                Err(message) => error.set(Some(message)),
            }
        });
    };

    let refresh = move |_| {
        let mut app = app;
        let mut error = error;
        spawn(async move {
            if let Some(user) = api::refresh_user().await {
                (app.auth_user).set(Some(user));
            }
            match api::refresh_progress().await {
                Some(state) => (app.user_state).set(state),
                None => error.set(Some("Synchronisation impossible pour le moment.".to_string())),
            }
        });
    };

    let signout = move |_| {
        let mut app = app;
        let nav = nav.clone();
        spawn(async move {
            api::signout().await;
            (app.auth_user).set(None);
            (app.last_summary).set(None);
            (app.user_state).set(api::load_cached_state().await.unwrap_or_default());
            nav.push(Route::ModulesScreen {});
        });
    };

    rsx! {
        div { class: "app-shell",
            header { class: "row", style: "justify-content: space-between;",
                Link { to: Route::ModulesScreen {}, class: "btn btn-soft btn-sm", "← Modules" }
                Button {
                    variant: ButtonVariant::Soft,
                    small: true,
                    onclick: move |_| mode.set(mode().toggled()),
                    if is_dark { "☀️" } else { "🌙" }
                }
            }

            if let Some(user) = app.user() {
                AccountCard { user: user, on_refresh: refresh, on_signout: signout }
            } else {
                Card {
                    h1 {
                        class: "h-display",
                        style: "font-size: 24px; margin: 0 0 12px;",
                        if is_signup() { "Créer un compte" } else { "Se connecter" }
                    }

                    div { class: "stack", style: "gap: 10px;",
                        if is_signup() {
                            input {
                                class: "input",
                                placeholder: "Pseudo",
                                value: "{username}",
                                oninput: move |event| username.set(event.value())
                            }
                            div { class: "row", style: "gap: 8px;",
                                select {
                                    class: "input",
                                    value: "{programme}",
                                    onchange: move |event| programme.set(event.value()),
                                    for (id, label) in PROGRAMMES {
                                        option { value: "{id}", "{label}" }
                                    }
                                }
                                select {
                                    class: "input",
                                    value: "{annee}",
                                    onchange: move |event| {
                                        if let Ok(value) = event.value().parse() {
                                            annee.set(value);
                                        }
                                    },
                                    option { value: "1", "1ʳᵉ année" }
                                    option { value: "2", "2ᵉ année" }
                                    option { value: "3", "3ᵉ année" }
                                }
                            }
                            if programme() == "IG" && annee() == 3 {
                                label {
                                    style: "font-size: 12px; font-weight: 700; color: rgb(var(--muted));",
                                    "Spécialité (classe IG3)"
                                }
                                select {
                                    class: "input",
                                    value: "{filiere}",
                                    onchange: move |event| filiere.set(event.value()),
                                    option { value: "Aucune", "Aucune" }
                                    option { value: "ARI", "ARI" }
                                    option { value: "AIP", "AIP" }
                                }
                            }
                        }
                        input {
                            class: "input",
                            r#type: "email",
                            placeholder: "E-mail",
                            value: "{email}",
                            oninput: move |event| email.set(event.value())
                        }
                        input {
                            class: "input",
                            r#type: "password",
                            placeholder: "Mot de passe",
                            value: "{password}",
                            oninput: move |event| password.set(event.value())
                        }

                        if let Some(message) = error() {
                            p {
                                style: "color: #dc2626; font-size: 13px; font-weight: 600; margin: 0;",
                                "{message}"
                            }
                        }

                        Button {
                            variant: ButtonVariant::Primary,
                            disabled: busy(),
                            onclick: submit,
                            if busy() { "…" } else if is_signup() { "S'inscrire" } else { "Se connecter" }
                        }

                        Button {
                            variant: ButtonVariant::Soft,
                            onclick: move |_| {
                                error.set(None);
                                is_signup.set(!is_signup());
                            },
                            if is_signup() { "J'ai déjà un compte" } else { "Créer un compte" }
                        }
                    }
                }
            }
        }
    }
}

/// Compte connecté : identité, progression et actions de session.
#[component]
fn AccountCard(
    user: api::AuthUser,
    on_refresh: EventHandler<MouseEvent>,
    on_signout: EventHandler<MouseEvent>,
) -> Element {
    let app = use_context::<AppState>();
    let state = app.state();
    let progress = level_progress(state.xp);
    let tier = tier_for(progress.level);
    let daily_ratio = if state.daily_goal > 0 {
        state.daily.xp as f64 / state.daily_goal as f64
    } else {
        0.0
    };
    let class_label = match (user.programme.as_deref(), user.annee) {
        (Some(programme), Some(annee)) => format!("{programme}{annee}"),
        (Some(programme), None) => programme.to_string(),
        _ => "IG3".to_string(),
    };

    rsx! {
        Card {
            div { class: "row", style: "align-items: center; gap: 12px;",
                div {
                    class: "module-badge",
                    style: "background: #6366f126;",
                    span { style: "font-size: 26px;", "🎓" }
                }
                div { class: "stack", style: "gap: 2px; flex: 1; min-width: 0;",
                    h1 { class: "h-display", style: "font-size: 22px; margin: 0;", "{user.username}" }
                    p { class: "module-meta", style: "margin: 0;", "{user.email.clone().unwrap_or_default()}" }
                }
            }

            div { class: "row row-wrap", style: "gap: 6px; margin-top: 12px;",
                Chip { tone: ChipTone::Accent, "{class_label}" }
                if let Some(specialty) = user.filiere.clone() {
                    Chip { "{specialty}" }
                }
                Chip { "{tier.name}" }
            }

            ProgressBar {
                value: progress.ratio,
                label: "Niveau {progress.level} · {progress.current} / {progress.needed} XP"
            }

            div { class: "row", style: "gap: 8px; margin-top: 4px;",
                StatTile { value: "{state.xp}", label: "XP total" }
                StatTile { value: "{state.streak}", label: "Jours de série", hint: "record {state.best_streak}" }
                StatTile { value: "{state.total_chapters_read()}", label: "Chapitres lus" }
            }

            ProgressBar {
                value: daily_ratio.clamp(0.0, 1.0),
                label: "Objectif du jour · {state.daily.xp} / {state.daily_goal} XP"
            }

            div { class: "row row-wrap", style: "gap: 6px;",
                Chip { "{state.badges.len()} badges" }
                Chip { "{state.attempts.len()} tentatives" }
                Chip { "{state.counters.quizzes} QCM" }
            }

            div { class: "row", style: "gap: 8px; margin-top: 4px;",
                Button { variant: ButtonVariant::Soft, onclick: on_refresh, "Synchroniser" }
                Button { variant: ButtonVariant::Soft, onclick: on_signout, "Se déconnecter" }
            }
        }
    }
}
