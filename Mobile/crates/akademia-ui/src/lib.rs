//! Design system Akademia.
//!
//! Porte les tokens de `frontend/src/index.css` (9 thèmes × clair/sombre) en
//! composants Dioxus réutilisables. Les couleurs vivent dans
//! `app/assets/css/app.css` ; ce crate ne fournit que la structure HTML et les
//! classes utilitaires correspondantes.

mod button;
mod card;
mod demo;
mod progress;
mod theme;

pub use button::{Button, ButtonVariant};
pub use card::{Card, CardSoft, SectionTitle};
pub use demo::DesignSystemDemo;
pub use progress::{Chip, ChipTone, ProgressBar, StatTile};
pub use theme::{Mode, Theme};
