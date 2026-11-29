//! Domaine Akademia, indépendant de toute UI.
//!
//! Porte les règles du site (`frontend/src/lib/{types,gamification,progress,cursus}.ts`)
//! en fonctions pures : temps injecté, aucun accès réseau ni stockage.

pub mod cursus;
pub mod date;
pub mod gamification;
pub mod progress;
pub mod theme;
pub mod types;

pub use cursus::{AnneeId, ProgrammeId};
pub use theme::Theme;
pub use types::{
    Attempt, AttemptKind, ChapterMeta, Counters, FiliereId, Flashcard, Formation, FormationLesson,
    ModuleFeatures, ModuleMeta, PartMeta, Quest, Question, ReviewItem, Summary, UserState, XpLine,
};

/// Nom affiché de l'application.
pub const APP_NAME: &str = "Akademia";
