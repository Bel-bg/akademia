//! Génère le registre du contenu embarqué depuis `frontend/content`.
//!
//! `frontend/content` reste la source de vérité : ce script ne lit que le
//! système de fichiers et écrit `$OUT_DIR/registry.rs`, qui référence chaque
//! fichier via `include_str!`. Aucune copie, donc aucun risque de désynchro-
//! nisation entre le site et l'application mobile.

use std::fmt::Write as _;
use std::fs;
use std::path::{Path, PathBuf};

/// Racine du contenu, relative au crate (`Mobile/crates/akademia-content`).
const CONTENT: &str = "../../../frontend/content";

fn main() {
    let manifest = PathBuf::from(
        std::env::var("CARGO_MANIFEST_DIR").expect("CARGO_MANIFEST_DIR est défini par cargo"),
    );
    let content = manifest.join(CONTENT);
    let modules_dir = content.join("modules");

    println!("cargo:rerun-if-changed={}", content.display());
    println!("cargo:rerun-if-changed={}", modules_dir.display());

    let mut dirs: Vec<PathBuf> = fs::read_dir(&modules_dir)
        .unwrap_or_else(|error| {
            panic!(
                "contenu introuvable : {} ({error}) — le dépôt doit conserver frontend/content",
                modules_dir.display()
            )
        })
        .filter_map(Result::ok)
        .map(|entry| entry.path())
        .filter(|path| path.is_dir() && path.join("module.json").is_file())
        .collect();
    dirs.sort();
    assert!(
        !dirs.is_empty(),
        "aucun module trouvé dans {}",
        modules_dir.display()
    );

    let mut out = String::new();
    out.push_str("// Généré par build.rs depuis frontend/content — ne pas modifier.\n\n");

    let mut statics: Vec<String> = Vec::new();
    let mut total_chapters = 0usize;
    let mut total_exams = 0usize;

    for dir in &dirs {
        let id = dir
            .file_name()
            .and_then(|name| name.to_str())
            .expect("nom de module UTF-8")
            .to_string();
        let relative = |path: &Path| -> String {
            path.strip_prefix(&manifest)
                .unwrap_or_else(|_| {
                    panic!(
                        "chemin hors du crate : {} (attendu sous {})",
                        path.display(),
                        manifest.display()
                    )
                })
                .to_string_lossy()
                .replace('\\', "/")
        };

        let chapters = files_with_extension(&dir.join("chapters"), "md");
        let formations = files_with_extension(&dir.join("formations"), "json");
        let quests = files_with_extension(&dir.join("quests"), "json");
        let exams = files_with_extension(&dir.join("exams"), "json");

        total_chapters += chapters.len();
        total_exams += exams.len();

        let kw = id.to_uppercase().replace('-', "_");
        let _ = writeln!(out, "pub(crate) static MOD_{kw}: Module = Module {{");
        let _ = writeln!(out, "    assets: ModuleAssets {{");
        let _ = writeln!(out, "        id: {:?},", id);
        let _ = writeln!(
            out,
            "        meta: {},",
            lit(&relative(&dir.join("module.json")))
        );
        let _ = writeln!(out, "        chapters: &[");
        for path in &chapters {
            let name = path.file_name().unwrap().to_string_lossy().replace('\\', "/");
            let _ = writeln!(out, "            ({name:?}, {}),", lit(&relative(path)));
        }
        let _ = writeln!(out, "        ],");
        for (field, file) in [
            ("quiz", "quiz.json"),
            ("flashcards", "flashcards.json"),
            ("exam_index", "exams-index.json"),
        ] {
            let path = dir.join(file);
            if path.is_file() {
                let _ = writeln!(out, "        {field}: Some({}),", lit(&relative(&path)));
            } else {
                let _ = writeln!(out, "        {field}: None,");
            }
        }
        write_json_list(&mut out, "formations", &formations, &relative);
        write_json_list(&mut out, "quests", &quests, &relative);
        let _ = writeln!(out, "        exams: &[");
        for path in &exams {
            let _ = writeln!(
                out,
                "            ({}, {}),",
                exam_number(path),
                lit(&relative(path))
            );
        }
        let _ = writeln!(out, "        ],");
        let _ = writeln!(out, "    }},");
        for field in [
            "meta_parsed",
            "quiz_parsed",
            "cards_parsed",
            "exam_index_parsed",
            "exams_parsed",
            "formations_parsed",
            "quests_parsed",
        ] {
            let _ = writeln!(out, "    {field}: OnceLock::new(),");
        }
        let _ = writeln!(out, "}};\n");
        statics.push(format!("&MOD_{kw}"));
    }

    let _ = writeln!(out, "pub static MODULES: &[&Module] = &[");
    for name in &statics {
        let _ = writeln!(out, "    {name},");
    }
    let _ = writeln!(out, "];");

    let out_dir = PathBuf::from(std::env::var("OUT_DIR").expect("OUT_DIR est défini par cargo"));
    fs::write(out_dir.join("registry.rs"), out)
        .expect("écriture du registre généré impossible");

    if total_chapters == 0 || total_exams == 0 {
        panic!("contenu incomplet : {total_chapters} chapitres, {total_exams} examens");
    }
}

/// Fichiers d'une extension donnée, triés par nom ; dossier absent = liste vide.
fn files_with_extension(dir: &Path, extension: &str) -> Vec<PathBuf> {
    let Ok(entries) = fs::read_dir(dir) else {
        return Vec::new();
    };
    let mut files: Vec<PathBuf> = entries
        .filter_map(Result::ok)
        .map(|entry| entry.path())
        .filter(|path| {
            path.is_file() && path.extension().and_then(|ext| ext.to_str()) == Some(extension)
        })
        .collect();
    files.sort();
    files
}

/// Expression `include_str!` portable (chemin résolu depuis le crate).
fn lit(relative_path: &str) -> String {
    format!(
        "include_str!(concat!(env!(\"CARGO_MANIFEST_DIR\"), \"/{relative_path}\"))"
    )
}

/// Table `(id, contenu)` d'une liste de fichiers JSON.
fn write_json_list(
    out: &mut String,
    field: &str,
    files: &[PathBuf],
    relative: &dyn Fn(&Path) -> String,
) {
    let _ = writeln!(out, "        {field}: &[");
    for path in files {
        let id = path
            .file_stem()
            .and_then(|stem| stem.to_str())
            .expect("nom de fichier UTF-8");
        let _ = writeln!(out, "            ({id:?}, {}),", lit(&relative(path)));
    }
    let _ = writeln!(out, "        ],");
}

/// Numéro d'examen déduit du nom de fichier (`e07.json` → 7).
fn exam_number(path: &Path) -> u32 {
    let stem = path
        .file_stem()
        .and_then(|stem| stem.to_str())
        .unwrap_or_default();
    stem.trim_start_matches(|ch: char| !ch.is_ascii_digit())
        .parse()
        .unwrap_or_else(|_| panic!("numéro d'examen illisible : {}", path.display()))
}
