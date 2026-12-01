//! État global partagé par tous les écrans.

use akademia_core::types::{Summary, UserState};
use dioxus::prelude::*;

use crate::api::AuthUser;

/// État d'authentification + progression, fourni par le composant racine.
///
/// Les jetons eux-mêmes vivent dans le `localStorage` de la webview (voir
/// `api`) : seuls le profil et la progression sont gardés en signaux pour
/// l'affichage réactif.
#[derive(Clone, Copy)]
pub struct AppState {
    pub auth_user: Signal<Option<AuthUser>>,
    pub user_state: Signal<UserState>,
    pub ready: Signal<bool>,
    /// Dernier gain d'XP (chapitre lu) affiché en haut de l'écran de lecture.
    pub last_summary: Signal<Option<Summary>>,
}

impl AppState {
    pub fn is_logged_in(&self) -> bool {
        self.user().is_some()
    }

    pub fn user(&self) -> Option<AuthUser> {
        (self.auth_user)()
    }

    pub fn state(&self) -> UserState {
        (self.user_state)()
    }

    pub fn summary(&self) -> Option<Summary> {
        (self.last_summary)()
    }

    /// Session restaurée (jeton vérifié, progression chargée).
    pub fn is_ready(&self) -> bool {
        (self.ready)()
    }
}
