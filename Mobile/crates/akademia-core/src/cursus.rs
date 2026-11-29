//! Filières, années et spécialités de l'ENEAM.
//!
//! Portage de `frontend/src/lib/cursus.ts`. La source unique reste
//! `frontend/content/cursus.json`, partagée avec le web et le backend : elle est
//! embarquée à la compilation, donc aucune divergence possible.

use std::collections::HashMap;
use std::sync::OnceLock;

use serde::Deserialize;

use crate::theme::Theme;
use crate::types::{FiliereId, ModuleMeta};

/// Année d'études : 1, 2 ou 3.
pub type AnneeId = u8;

/// Code de programme (`IG`, `GRH`, …).
pub type ProgrammeId = &'static str;

/// Programme d'études.
#[derive(Clone, Debug, Deserialize)]
pub struct Programme {
    pub id: String,
    pub short: String,
    pub name: String,
    pub theme: Theme,
    pub annees: Vec<AnneeId>,
    /// Spécialités par année, ex. `{"3": ["ARI", "AIP"]}` pour IG.
    #[serde(default)]
    pub specialites: Option<HashMap<String, Vec<FiliereId>>>,
}

/// Spécialité de 3ᵉ année.
#[derive(Clone, Debug, Deserialize)]
pub struct Specialite {
    pub id: FiliereId,
    pub name: String,
    pub theme: Theme,
    pub color: String,
}

#[derive(Deserialize)]
struct CursusFile {
    programmes: Vec<Programme>,
    specialites: HashMap<String, Specialite>,
}

static CURSUS: OnceLock<CursusFile> = OnceLock::new();

fn data() -> &'static CursusFile {
    CURSUS.get_or_init(|| {
        serde_json::from_str(include_str!("../../../../frontend/content/cursus.json"))
            .expect("frontend/content/cursus.json doit rester un JSON valide")
    })
}

/// Tous les programmes, dans l'ordre du fichier.
pub fn programmes() -> &'static [Programme] {
    &data().programmes
}

/// Les spécialités (`ARI`, `AIP`).
pub fn specialites() -> &'static HashMap<String, Specialite> {
    &data().specialites
}

/// Spécialité par identifiant.
pub fn specialite(id: FiliereId) -> Option<&'static Specialite> {
    data().specialites.get(id.as_str())
}

/// Programmes disponibles.
pub const ANNEES: [AnneeId; 3] = [1, 2, 3];
pub const DEFAULT_PROGRAMME: &str = "IG";
/// Classe concernée par la Battle.
pub const BATTLE_CLASS: &str = "IG3";

/// Programme normalisé (valeur inconnue → `IG`).
pub fn normalize_programme(value: &str) -> ProgrammeId {
    let wanted = value.trim().to_ascii_uppercase();
    data()
        .programmes
        .iter()
        .find(|programme| programme.id.eq_ignore_ascii_case(&wanted))
        .map(|programme| programme.id.as_str())
        .unwrap_or(DEFAULT_PROGRAMME)
}

/// Année normalisée depuis un nombre : 1 et 2 restent telles quelles, tout le
/// reste vaut 3 (comportement des comptes existants).
pub fn normalize_annee_num(value: u8) -> AnneeId {
    match value {
        1 => 1,
        2 => 2,
        _ => 3,
    }
}

/// Année normalisée depuis une chaîne (`"IG2"`, `"3"`, `""`…).
pub fn normalize_annee(value: &str) -> AnneeId {
    let digits: String = value.chars().filter(char::is_ascii_digit).collect();
    if digits.is_empty() {
        return 3;
    }
    normalize_annee_num(digits.parse().unwrap_or(3))
}

/// Métadonnées d'un programme.
pub fn programme_meta(programme: &str) -> &'static Programme {
    let id = normalize_programme(programme);
    data()
        .programmes
        .iter()
        .find(|candidate| candidate.id == id)
        .expect("programme normalisé présent")
}

/// Spécialités proposées pour un programme et une année.
pub fn specialites_for(programme: &str, annee: AnneeId) -> &'static [FiliereId] {
    programme_meta(programme)
        .specialites
        .as_ref()
        .and_then(|map| map.get(&annee.to_string()))
        .map(Vec::as_slice)
        .unwrap_or(&[])
}

/// Spécialité valide pour ce programme/cette année, sinon `None`.
pub fn normalize_specialite_for(
    programme: &str,
    annee: AnneeId,
    value: Option<&str>,
) -> Option<FiliereId> {
    let id = FiliereId::parse(value?)?;
    specialites_for(programme, annee)
        .contains(&id)
        .then_some(id)
}

/// Identité scolaire déduite des valeurs brutes.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Identity {
    pub programme: ProgrammeId,
    pub annee: AnneeId,
    /// `Some` uniquement en IG3.
    pub filiere: Option<FiliereId>,
    pub theme: Theme,
}

/// Calcule l'identité (programme, année, spécialité, thème) d'un étudiant.
pub fn identity_of(programme: &str, annee: &str, filiere: Option<&str>) -> Identity {
    let programme = normalize_programme(programme);
    let annee = normalize_annee(annee);
    let filiere = normalize_specialite_for(programme, annee, filiere);
    Identity {
        programme,
        annee,
        filiere,
        theme: theme_for(programme, annee, filiere),
    }
}

/// Thème par défaut d'une classe : celui de la spécialité, sinon du programme.
pub fn theme_for(programme: &str, annee: AnneeId, specialite: Option<FiliereId>) -> Theme {
    match normalize_specialite_for(programme, annee, specialite.map(|s| s.as_str()).as_deref()) {
        Some(spec) => crate::cursus::specialite(spec)
            .map(|s| s.theme)
            .unwrap_or(Theme::Ciel),
        None => programme_meta(programme).theme,
    }
}

/// « IG3 », « GRH2 »…
pub fn class_code(programme: &str, annee: AnneeId) -> String {
    format!("{}{}", normalize_programme(programme), normalize_annee_num(annee))
}

/// « IG3 · ARI » ou « GRH2 ».
pub fn class_label(programme: &str, annee: AnneeId, specialite: Option<&str>) -> String {
    let annee = normalize_annee_num(annee);
    match normalize_specialite_for(programme, annee, specialite) {
        Some(spec) => format!("{} · {}", class_code(programme, annee), spec),
        None => class_code(programme, annee),
    }
}

/// « 1ʳᵉ année », « 2ᵉ année »…
pub fn annee_label(annee: AnneeId) -> String {
    match normalize_annee_num(annee) {
        1 => "1ʳᵉ année".to_string(),
        other => format!("{other}ᵉ année"),
    }
}

/// La classe est-elle celle de la Battle ?
pub fn is_battle_class(programme: &str, annee: AnneeId) -> bool {
    class_code(programme, annee) == BATTLE_CLASS
}

/// Analyse un code de classe (`"IG3"` → IG + 3).
pub fn parse_class_code(code: &str) -> Option<(ProgrammeId, AnneeId)> {
    let code = code.trim();
    let split = code.find(|c: char| c.is_ascii_digit())?;
    let (letters, digits) = code.split_at(split);
    let annee = digits.parse::<u8>().ok()?;
    if !(1..=3).contains(&annee) {
        return None;
    }
    let programme = normalize_programme(letters);
    // Un identifiant inconnu retombe sur IG : on refuse alors le code.
    if !programme.eq_ignore_ascii_case(letters) {
        return None;
    }
    Some((programme, annee))
}

// ---------- Contenu : quels modules pour quelle classe ----------

/// Codes d'accès d'un étudiant : sa classe, et classe + spécialité (`IG3`, `IG3-ARI`).
pub fn access_codes(programme: &str, annee: AnneeId, specialite: Option<&str>) -> Vec<String> {
    let annee = normalize_annee_num(annee);
    let base = class_code(programme, annee);
    match normalize_specialite_for(programme, annee, specialite) {
        Some(spec) => vec![base.clone(), format!("{base}-{spec}")],
        None => vec![base],
    }
}

/// Classes visées par un module. Ancien format : `annee: 2` = `IG2`, absent = `IG3`.
pub fn module_codes(module: &ModuleMeta) -> Vec<String> {
    match &module.cursus {
        Some(cursus) if !cursus.is_empty() => cursus.clone(),
        _ => vec![format!("IG{}", normalize_annee_num(module.annee.unwrap_or(3)))],
    }
}

/// Ce module est-il ouvert à cette classe ?
pub fn module_visible_for(
    module: &ModuleMeta,
    programme: &str,
    annee: AnneeId,
    specialite: Option<&str>,
) -> bool {
    let mine = access_codes(programme, annee, specialite);
    module_codes(module)
        .iter()
        .any(|code| mine.iter().any(|m| m == code))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn loads_the_shared_cursus_file() {
        assert_eq!(programmes().len(), 8);
        assert_eq!(programmes()[0].id, "IG");
        assert_eq!(specialites().len(), 2);
        assert_eq!(specialite(FiliereId::Aip).unwrap().theme, Theme::Violet);
    }

    #[test]
    fn normalizes_programmes_and_years() {
        assert_eq!(normalize_programme("grh"), "GRH");
        assert_eq!(normalize_programme(" GFC "), "GFC");
        assert_eq!(normalize_programme("inconnu"), "IG");
        assert_eq!(normalize_annee("IG2"), 2);
        assert_eq!(normalize_annee("1"), 1);
        assert_eq!(normalize_annee(""), 3);
        assert_eq!(normalize_annee_num(0), 3);
    }

    #[test]
    fn specialites_exist_only_in_ig3() {
        assert_eq!(specialites_for("IG", 3), &[FiliereId::Ari, FiliereId::Aip]);
        assert!(specialites_for("IG", 2).is_empty());
        assert!(specialites_for("GRH", 3).is_empty());
        assert_eq!(
            normalize_specialite_for("IG", 3, Some("ari")),
            Some(FiliereId::Ari)
        );
        assert_eq!(normalize_specialite_for("GRH", 3, Some("ARI")), None);
        assert_eq!(normalize_specialite_for("IG", 2, Some("AIP")), None);
    }

    #[test]
    fn derives_identity_and_theme() {
        let identity = identity_of("IG", "3", Some("AIP"));
        assert_eq!(identity.programme, "IG");
        assert_eq!(identity.annee, 3);
        assert_eq!(identity.filiere, Some(FiliereId::Aip));
        assert_eq!(identity.theme, Theme::Violet);

        // La spécialité ne s'applique pas en IG2 : thème du programme.
        assert_eq!(identity_of("IG", "2", Some("AIP")).theme, Theme::Ciel);
        assert_eq!(identity_of("GRH", "1", None).theme, Theme::Corail);
    }

    #[test]
    fn formats_class_codes_and_labels() {
        assert_eq!(class_code("IG", 3), "IG3");
        assert_eq!(class_code("grh", 1), "GRH1");
        assert_eq!(class_label("IG", 3, Some("ARI")), "IG3 · ARI");
        assert_eq!(class_label("IG", 2, Some("ARI")), "IG2");
        assert_eq!(annee_label(1), "1ʳᵉ année");
        assert_eq!(annee_label(3), "3ᵉ année");
        assert!(is_battle_class("IG", 3));
        assert!(!is_battle_class("IG", 2));
    }

    #[test]
    fn parses_class_codes() {
        assert_eq!(parse_class_code("IG3"), Some(("IG", 3)));
        assert_eq!(parse_class_code("grh2"), Some(("GRH", 2)));
        assert_eq!(parse_class_code("IG4"), None);
        assert_eq!(parse_class_code("ZZ3"), None);
        assert_eq!(parse_class_code(""), None);
    }

    #[test]
    fn resolves_module_visibility() {
        let mut module = ModuleMeta {
            id: "bdd-oracle".into(),
            cursus: Some(vec!["IG3-ARI".into()]),
            ..Default::default()
        };
        assert!(module_visible_for(&module, "IG", 3, Some("ARI")));
        assert!(!module_visible_for(&module, "IG", 3, Some("AIP")));
        assert!(!module_visible_for(&module, "IG", 2, None));

        // Ancien format : annee 2 = IG2
        module.cursus = None;
        module.annee = Some(2);
        assert_eq!(module_codes(&module), vec!["IG2".to_string()]);
        assert!(module_visible_for(&module, "IG", 2, None));
        assert!(!module_visible_for(&module, "IG", 3, None));

        // Sans info : IG3
        module.annee = None;
        assert_eq!(module_codes(&module), vec!["IG3".to_string()]);
    }

    #[test]
    fn access_codes_follow_the_specialty() {
        assert_eq!(access_codes("IG", 3, Some("ARI")), vec!["IG3", "IG3-ARI"]);
        assert_eq!(access_codes("IG", 2, Some("ARI")), vec!["IG2"]);
        assert_eq!(access_codes("GRH", 1, None), vec!["GRH1"]);
    }
}
