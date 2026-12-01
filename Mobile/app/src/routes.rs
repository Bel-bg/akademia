//! Routes de l'application (mêmes chemins que le site web).

use dioxus::prelude::*;

use crate::screens::{AuthScreen, ChapterScreen, ModuleDetailScreen, ModulesScreen};

/// Écrans navigables. Les URL reprennent celles du web pour que les liens
/// partagés restent lisibles. Chaque variante porte le nom de son composant,
/// comme l'exige `#[derive(Routable)]`.
#[derive(Clone, Debug, PartialEq, Routable)]
pub enum Route {
    /// Liste des modules.
    #[route("/")]
    ModulesScreen {},
    #[route("/auth")]
    AuthScreen {},
    /// Détail d'un module et parcours de ses chapitres.
    #[route("/module/:id")]
    ModuleDetailScreen { id: String },
    /// Lecture d'un chapitre.
    #[route("/module/:id/chapitre/:chapter_id")]
    ChapterScreen { id: String, chapter_id: String },
}
