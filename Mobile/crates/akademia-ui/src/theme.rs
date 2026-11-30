//! Thème et mode couleur de l'UI.
//!
//! Les 9 thèmes viennent du domaine (`akademia-core`) : une seule source de
//! vérité, partagée avec la progression et le contenu. Seul le mode
//! clair/sombre est propre à la présentation.

pub use akademia_core::Theme;

/// Mode clair / sombre.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum Mode {
    #[default]
    Light,
    Dark,
}

impl Mode {
    /// Valeur de l'attribut `data-mode`.
    pub const fn slug(self) -> &'static str {
        match self {
            Mode::Light => "light",
            Mode::Dark => "dark",
        }
    }

    /// Inverse le mode courant.
    pub const fn toggled(self) -> Mode {
        match self {
            Mode::Light => Mode::Dark,
            Mode::Dark => Mode::Light,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{Mode, Theme};

    #[test]
    fn tokens_match_the_web_stylesheet() {
        assert_eq!(Theme::Emeraude.slug(), "emeraude");
        assert_eq!(Theme::default().slug(), "ciel");
        assert_eq!(Theme::ALL.len(), 9);
    }

    #[test]
    fn modes_toggle() {
        assert_eq!(Mode::Dark.toggled().slug(), "light");
        assert_eq!(Mode::Light.toggled().slug(), "dark");
    }
}
