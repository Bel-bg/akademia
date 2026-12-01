//! Écrans de l'application.

mod auth;
mod chapter;
mod module_detail;
mod modules;

pub use auth::AuthScreen;
pub use chapter::ChapterScreen;
pub use module_detail::ModuleDetailScreen;
pub use modules::ModulesScreen;

use std::collections::HashSet;

use akademia_content::Module;

/// « 12 h » ou « 12,5 h » selon la précision du programme.
pub(crate) fn hours_label(hours: f64) -> String {
    if (hours.fract()).abs() < f64::EPSILON {
        format!("~{hours:.0} h")
    } else {
        format!("~{hours:.1} h")
    }
}

/// « 1 formation » / « 11 formations » : accord du compteur.
pub(crate) fn count_label(count: usize, singular: &str, plural: &str) -> String {
    format!("{count} {}", if count == 1 { singular } else { plural })
}

/// Chapitre prêt à l'affichage (parcours et lecteur).
#[derive(Clone, PartialEq)]
pub(crate) struct ChapterRow {
    pub id: String,
    pub number: String,
    pub title: String,
    pub summary: String,
    pub minutes: u32,
}

/// Partie du programme et ses chapitres.
#[derive(Clone, PartialEq)]
pub(crate) struct PartView {
    pub title: String,
    pub chapters: Vec<ChapterRow>,
}

fn row_of(chapter: &akademia_core::types::ChapterMeta) -> ChapterRow {
    ChapterRow {
        id: chapter.id.clone(),
        number: chapter.number.clone(),
        title: chapter.title.clone(),
        summary: chapter.summary.clone(),
        minutes: chapter.minutes,
    }
}

/// Regroupe les chapitres par partie, en signalant ceux qui n'en ont pas.
pub(crate) fn parts_of(module: &Module) -> Vec<PartView> {
    let meta = module.meta();
    let mut seen: HashSet<&str> = HashSet::new();
    let mut parts = Vec::new();

    for part in &meta.parts {
        let mut chapters = Vec::new();
        for id in &part.chapters {
            let Some(chapter) = meta.chapters.iter().find(|chapter| &chapter.id == id) else {
                continue;
            };
            if seen.insert(chapter.id.as_str()) {
                chapters.push(row_of(chapter));
            }
        }
        if !chapters.is_empty() {
            parts.push(PartView {
                title: part.title.clone(),
                chapters,
            });
        }
    }

    // Robustesse : un chapitre ajouté au programme mais absent des parties
    // ne doit pas disparaître silencieusement.
    let orphans: Vec<ChapterRow> = meta
        .chapters
        .iter()
        .filter(|chapter| !seen.contains(chapter.id.as_str()))
        .map(row_of)
        .collect();
    if !orphans.is_empty() {
        parts.push(PartView {
            title: "Autres chapitres".to_string(),
            chapters: orphans,
        });
    }

    parts
}

/// Chapitres dans l'ordre de lecture (celui du parcours affiché).
pub(crate) fn chapter_sequence(module: &Module) -> Vec<ChapterRow> {
    parts_of(module)
        .into_iter()
        .flat_map(|part| part.chapters)
        .collect()
}
