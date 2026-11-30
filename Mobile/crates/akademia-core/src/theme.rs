//! Les 9 thèmes de couleur, partagés par le domaine et l'UI.

use serde::{Deserialize, Deserializer, Serialize, Serializer};

/// Thème de couleur (`ThemeId` côté web).
#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Default)]
pub enum Theme {
    #[default]
    Ciel,
    Corail,
    Cyan,
    Violet,
    Emeraude,
    Ambre,
    Rose,
    Ardoise,
    Bordeaux,
}

impl Theme {
    /// Tous les thèmes, dans l'ordre d'affichage.
    pub const ALL: [Theme; 9] = [
        Theme::Ciel,
        Theme::Corail,
        Theme::Cyan,
        Theme::Violet,
        Theme::Emeraude,
        Theme::Ambre,
        Theme::Rose,
        Theme::Ardoise,
        Theme::Bordeaux,
    ];

    /// Valeur de l'attribut `data-theme` et du JSON persisté.
    pub const fn slug(self) -> &'static str {
        match self {
            Theme::Ciel => "ciel",
            Theme::Corail => "corail",
            Theme::Cyan => "cyan",
            Theme::Violet => "violet",
            Theme::Emeraude => "emeraude",
            Theme::Ambre => "ambre",
            Theme::Rose => "rose",
            Theme::Ardoise => "ardoise",
            Theme::Bordeaux => "bordeaux",
        }
    }

    /// Libellé affiché à l'utilisateur.
    pub const fn label(self) -> &'static str {
        match self {
            Theme::Ciel => "Ciel",
            Theme::Corail => "Corail",
            Theme::Cyan => "Cyan",
            Theme::Violet => "Violet",
            Theme::Emeraude => "Émeraude",
            Theme::Ambre => "Ambre",
            Theme::Rose => "Rose",
            Theme::Ardoise => "Ardoise",
            Theme::Bordeaux => "Bordeaux",
        }
    }

    /// Analogue tolérant de `theme` côté web (valeur inconnue → `Ciel`).
    pub fn from_slug(value: &str) -> Theme {
        let wanted = value.trim().to_ascii_lowercase();
        Theme::ALL
            .into_iter()
            .find(|theme| theme.slug() == wanted)
            .unwrap_or(Theme::Ciel)
    }
}

impl Serialize for Theme {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_str(self.slug())
    }
}

/// Désérialisation tolérante : un thème inconnu retombe sur `Ciel` au lieu de
/// faire échouer l'état complet.
impl<'de> Deserialize<'de> for Theme {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let raw = String::deserialize(deserializer)?;
        Ok(Theme::from_slug(&raw))
    }
}

#[cfg(test)]
mod tests {
    use super::Theme;

    #[test]
    fn slugs_round_trip() {
        for theme in Theme::ALL {
            assert_eq!(Theme::from_slug(theme.slug()), theme);
            assert!(!theme.label().is_empty());
        }
        assert_eq!(Theme::from_slug("inconnu"), Theme::Ciel);
        assert_eq!(Theme::from_slug("  VIOLET "), Theme::Violet);
    }

    #[test]
    fn serializes_like_the_web() {
        assert_eq!(serde_json::to_string(&Theme::Emeraude).unwrap(), "\"emeraude\"");
        let parsed: Theme = serde_json::from_str("\"bordeaux\"").unwrap();
        assert_eq!(parsed, Theme::Bordeaux);
    }
}
