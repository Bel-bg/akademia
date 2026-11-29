//! Rendu du Markdown de `frontend/content`.
//!
//! Le site web s'appuie sur `react-markdown` + `remark-gfm` et extrait d'abord
//! les cadres d'apprentissage (`:::retenir`, `:::exemple`, `:::attention`,
//! `:::examen`) avant de rendre le reste. Ce module reproduit le même
//! sous-ensemble en Rust, sans dépendance supplémentaire : titres, paragraphes,
//! listes (imbriquées), tableaux, blocs de code, citations, séparateurs, gras,
//! italique, code en ligne, liens et cadres d'apprentissage.
//!
//! Le contenu reste la source de vérité : ce rendu se contente de le lire, il
//! ne suppose ni volumes ni chapitres particuliers.

use dioxus::prelude::*;

/* ---------------------------------------------------------------------- */
/* Modèle                                                                  */
/* ---------------------------------------------------------------------- */

/// Fragment de texte enrichi.
#[derive(Clone, Debug, PartialEq)]
enum Inline {
    Text(String),
    Code(String),
    Bold(Vec<Inline>),
    Italic(Vec<Inline>),
    Strike(Vec<Inline>),
    Link { text: String, href: String },
    Image { alt: String, src: String },
    Sub(Vec<Inline>),
    Sup(Vec<Inline>),
}

/// Balises HTML en ligne connues : on garde leur contenu, on rend leur forme.
const INLINE_TAGS: [&str; 10] = [
    "b", "i", "em", "strong", "code", "kbd", "mark", "span", "u", "a",
];

/// Élément de liste et sa descendance éventuelle.
#[derive(Clone, Debug, PartialEq)]
struct ListItem {
    text: String,
    children: Vec<ListItem>,
    children_ordered: bool,
}

/// Cadre d'apprentissage du cours.
#[derive(Clone, Copy, Debug, PartialEq)]
enum CalloutKind {
    Retenir,
    Exemple,
    Attention,
    Examen,
}

impl CalloutKind {
    fn from_tag(tag: &str) -> Option<Self> {
        match tag {
            "retenir" => Some(Self::Retenir),
            "exemple" => Some(Self::Exemple),
            "attention" => Some(Self::Attention),
            "examen" => Some(Self::Examen),
            _ => None,
        }
    }

    fn slug(self) -> &'static str {
        match self {
            Self::Retenir => "retenir",
            Self::Exemple => "exemple",
            Self::Attention => "attention",
            Self::Examen => "examen",
        }
    }

    fn label(self) -> &'static str {
        match self {
            Self::Retenir => "À retenir",
            Self::Exemple => "Exemple concret",
            Self::Attention => "Attention / Piège",
            Self::Examen => "Pour l'examen",
        }
    }

    fn emoji(self) -> &'static str {
        match self {
            Self::Retenir => "📌",
            Self::Exemple => "✨",
            Self::Attention => "⚠️",
            Self::Examen => "🎓",
        }
    }
}

/// Section repérable du chapitre (titre `h2`/`h3` et son ancre).
#[derive(Clone, Debug, PartialEq)]
pub struct Section {
    pub id: String,
    pub level: u8,
    pub text: String,
}

/// Bloc du document.
#[derive(Clone, Debug, PartialEq)]
enum Block {
    Heading {
        level: u8,
        text: String,
        /// Ancre unique du titre (`slug`), comme `rehype-slug` sur le web.
        id: String,
    },
    Paragraph(String),
    Code { lang: String, code: String },
    List { ordered: bool, items: Vec<ListItem> },
    Table { head: Vec<String>, rows: Vec<Vec<String>> },
    Quote(Vec<Block>),
    Rule,
    /// `<details><summary>…</summary>…</details>` : corrigé d'exercice.
    Details { summary: String, blocks: Vec<Block> },
    Callout {
        kind: CalloutKind,
        title: String,
        blocks: Vec<Block>,
    },
}

/* ---------------------------------------------------------------------- */
/* Analyse des blocs                                                       */
/* ---------------------------------------------------------------------- */

/// Découpe un chapitre en blocs affichables.
fn parse(markdown: &str) -> Vec<Block> {
    let cleaned = markdown.replace('\r', "");
    let lines: Vec<&str> = cleaned.lines().collect();
    let mut blocks = parse_blocks(&lines);
    let mut used = std::collections::HashMap::new();
    assign_ids(&mut blocks, &mut used);
    blocks
}

/// Sommaire du chapitre : les titres `h2`/`h3` et leurs ancres, dans l'ordre.
pub fn outline(markdown: &str) -> Vec<Section> {
    let blocks = parse(markdown);
    let mut sections = Vec::new();
    collect_sections(&blocks, &mut sections);
    sections
}

fn collect_sections(blocks: &[Block], out: &mut Vec<Section>) {
    for block in blocks {
        match block {
            Block::Heading {
                level,
                text,
                id,
            } if (2..=3).contains(level) => out.push(Section {
                id: id.clone(),
                level: *level,
                text: plain_text(text),
            }),
            Block::Quote(inner)
            | Block::Details { blocks: inner, .. }
            | Block::Callout { blocks: inner, .. } => collect_sections(inner, out),
            _ => {}
        }
    }
}

/// Donne une ancre unique à chaque titre, y compris dans les cadres et les
/// corrigés, pour que les liens du sommaire ne visent jamais le vide.
fn assign_ids(blocks: &mut [Block], used: &mut std::collections::HashMap<String, usize>) {
    for block in blocks {
        match block {
            Block::Heading { text, id, .. } => {
                let base = slugify(&plain_text(text));
                let count = used.entry(base.clone()).or_insert(0);
                *id = if *count == 0 {
                    base
                } else {
                    format!("{base}-{count}")
                };
                *count += 1;
            }
            Block::Quote(inner)
            | Block::Details { blocks: inner, .. }
            | Block::Callout { blocks: inner, .. } => assign_ids(inner, used),
            _ => {}
        }
    }
}

/// Ancre façon GitHub : `2.1 Les droits d'accès` → `21-les-droits-daccès`.
fn slugify(text: &str) -> String {
    let mut slug = String::new();
    let mut dashed = false;
    for ch in text.chars() {
        if ch.is_alphanumeric() {
            for lower in ch.to_lowercase() {
                slug.push(lower);
            }
            dashed = false;
        } else if ch == '-' || ch == '_' {
            if !slug.is_empty() && !dashed {
                slug.push('-');
            }
            dashed = true;
        } else if ch.is_whitespace() && !slug.is_empty() && !dashed {
            slug.push('-');
            dashed = true;
        }
    }
    while slug.ends_with('-') {
        slug.pop();
    }
    if slug.is_empty() {
        "section".to_string()
    } else {
        slug
    }
}

/// Texte brut d'un fragment enrichi (pour les ancres et le sommaire).
fn plain_text(text: &str) -> String {
    fn walk(nodes: &[Inline], out: &mut String) {
        for node in nodes {
            match node {
                Inline::Text(text) | Inline::Code(text) => out.push_str(text),
                Inline::Link { text, .. } => out.push_str(text),
                Inline::Image { alt, .. } => out.push_str(alt),
                Inline::Bold(inner)
                | Inline::Italic(inner)
                | Inline::Strike(inner)
                | Inline::Sub(inner)
                | Inline::Sup(inner) => walk(inner, out),
            }
        }
    }

    let mut out = String::new();
    walk(&parse_inline(text), &mut out);
    out.trim().to_string()
}

fn parse_blocks(lines: &[&str]) -> Vec<Block> {
    let mut blocks = Vec::new();
    let mut i = 0;

    while i < lines.len() {
        let line = lines[i];
        let trimmed = line.trim();

        if trimmed.is_empty() {
            i += 1;
            continue;
        }

        // Cadre d'apprentissage : `:::type Titre` … `:::`.
        if let Some(rest) = trimmed.strip_prefix(":::") {
            let mut parts = rest.splitn(2, ' ');
            let tag = parts.next().unwrap_or("").trim();
            let title = parts.next().unwrap_or("").trim().to_string();
            let mut body = Vec::new();
            i += 1;
            while i < lines.len() && lines[i].trim() != ":::" {
                body.push(lines[i]);
                i += 1;
            }
            i += 1; // ligne de fermeture

            match CalloutKind::from_tag(tag) {
                Some(kind) => blocks.push(Block::Callout {
                    kind,
                    title,
                    blocks: parse_blocks(&body),
                }),
                // Balise inconnue : on garde le texte pour ne rien perdre.
                None => {
                    let text: String = body.join(" ").trim().to_string();
                    if !text.is_empty() {
                        blocks.push(Block::Paragraph(text));
                    }
                }
            }
            continue;
        }

        // Bloc de code délimité.
        if let Some(fence) = trimmed.strip_prefix("```") {
            let lang = fence.trim().to_string();
            let mut code = String::new();
            i += 1;
            while i < lines.len() && !lines[i].trim_start().starts_with("```") {
                if !code.is_empty() {
                    code.push('\n');
                }
                code.push_str(lines[i].trim_end());
                i += 1;
            }
            i += 1; // clôture
            blocks.push(Block::Code { lang, code });
            continue;
        }

        // Titre.
        if trimmed.starts_with('#') {
            let level = trimmed.chars().take_while(|c| *c == '#').count() as u8;
            let text = trimmed[level as usize..].trim();
            if level <= 6 && !text.is_empty() {
                blocks.push(Block::Heading {
                    level,
                    text: text.to_string(),
                    id: String::new(),
                });
                i += 1;
                continue;
            }
        }

        // Séparateur.
        if matches!(trimmed, "---" | "***" | "___") {
            blocks.push(Block::Rule);
            i += 1;
            continue;
        }

        // Corrigé repliable du contenu : `<details><summary>…</summary>…`.
        if trimmed.starts_with("<details") {
            let mut summary = String::new();
            let mut body: Vec<&str> = Vec::new();
            let mut in_summary = false;
            i += 1;
            while i < lines.len() && !lines[i].trim().starts_with("</details>") {
                let current = lines[i].trim();
                if !in_summary && current.starts_with("<summary") {
                    let rest = current
                        .trim_start_matches("<summary")
                        .trim_start_matches('>');
                    match rest.find("</summary>") {
                        Some(end) => summary.push_str(rest[..end].trim()),
                        None => {
                            summary.push_str(rest.trim());
                            in_summary = true;
                        }
                    }
                } else if in_summary {
                    if let Some(end) = current.find("</summary>") {
                        summary.push(' ');
                        summary.push_str(current[..end].trim());
                        in_summary = false;
                    } else {
                        summary.push(' ');
                        summary.push_str(current);
                    }
                } else {
                    body.push(lines[i]);
                }
                i += 1;
            }
            i += 1; // </details>
            let summary = if summary.trim().is_empty() {
                "Corrigé".to_string()
            } else {
                summary.trim().to_string()
            };
            blocks.push(Block::Details {
                summary,
                blocks: parse_blocks(&body),
            });
            continue;
        }

        // Tableau : une ligne d'en-tête suivie d'une ligne de tirets.
        if trimmed.contains('|')
            && lines
                .get(i + 1)
                .is_some_and(|next| is_table_separator(next))
        {
            let head = table_cells(trimmed);
            i += 2;
            let mut rows = Vec::new();
            while i < lines.len() && !lines[i].trim().is_empty() && lines[i].contains('|') {
                rows.push(table_cells(lines[i]));
                i += 1;
            }
            blocks.push(Block::Table { head, rows });
            continue;
        }

        // Citation.
        if trimmed.starts_with('>') {
            let mut inner = Vec::new();
            while i < lines.len() && lines[i].trim_start().starts_with('>') {
                let text = lines[i].trim_start().trim_start_matches('>');
                inner.push(text.strip_prefix(' ').unwrap_or(text));
                i += 1;
            }
            blocks.push(Block::Quote(parse_blocks(&inner)));
            continue;
        }

        // Liste (ordonnée ou à puces), avec imbrication par indentation.
        if let Some(first) = list_marker(line) {
            let ordered = first.ordered;
            let base = first.indent;
            let mut raw: Vec<(usize, bool, String)> = Vec::new();

            while i < lines.len() {
                let current = lines[i];
                if current.trim().is_empty() {
                    // Une ligne vide ne coupe la liste que si elle la termine.
                    let continues = lines
                        .get(i + 1)
                        .is_some_and(|next| list_marker(next).is_some());
                    if continues {
                        i += 1;
                        continue;
                    }
                    break;
                }

                if let Some(marker) = list_marker(current) {
                    if marker.ordered != ordered && marker.indent <= base {
                        break;
                    }
                    raw.push((marker.indent, marker.ordered, marker.text.to_string()));
                    i += 1;
                    continue;
                }

                if starts_block(lines, i) {
                    break;
                }

                // Continuation de l'élément courant.
                if let Some(last) = raw.last_mut() {
                    last.2.push(' ');
                    last.2.push_str(current.trim());
                    i += 1;
                    continue;
                }
                break;
            }

            let mut pos = 0;
            let items = build_items(&raw, &mut pos, 0);
            blocks.push(Block::List { ordered, items });
            continue;
        }

        // Paragraphe : lignes consécutives réunies par une espace.
        let mut text = String::new();
        while i < lines.len() {
            let current = lines[i];
            if current.trim().is_empty() {
                break;
            }
            if !text.is_empty() && starts_block(lines, i) {
                break;
            }
            if !text.is_empty() {
                text.push(' ');
            }
            text.push_str(current.trim());
            i += 1;
        }
        if !text.is_empty() {
            blocks.push(Block::Paragraph(text));
        }
    }

    blocks
}

/// Une ligne ouvre-t-elle un nouveau bloc (donc termine le paragraphe) ?
fn starts_block(lines: &[&str], index: usize) -> bool {
    let trimmed = lines[index].trim();
    if trimmed.is_empty()
        || trimmed.starts_with('#')
        || trimmed.starts_with("```")
        || trimmed.starts_with(":::")
        || trimmed.starts_with('>')
        || matches!(trimmed, "---" | "***" | "___")
        || list_marker(lines[index]).is_some()
    {
        return true;
    }
    trimmed.contains('|')
        && lines
            .get(index + 1)
            .is_some_and(|next| is_table_separator(next))
}

struct Marker<'a> {
    indent: usize,
    ordered: bool,
    text: &'a str,
}

fn list_marker(line: &str) -> Option<Marker<'_>> {
    let indent = line.len() - line.trim_start().len();
    let rest = &line[indent..];

    for prefix in ["- ", "* ", "+ "] {
        if let Some(text) = rest.strip_prefix(prefix) {
            return Some(Marker {
                indent,
                ordered: false,
                text: text.trim_end(),
            });
        }
    }

    let digits = rest.chars().take_while(char::is_ascii_digit).count();
    if digits > 0 && rest[digits..].starts_with(". ") {
        return Some(Marker {
            indent,
            ordered: true,
            text: rest[digits + 2..].trim_end(),
        });
    }

    None
}

fn build_items(raw: &[(usize, bool, String)], pos: &mut usize, min_indent: usize) -> Vec<ListItem> {
    let mut items = Vec::new();
    while *pos < raw.len() {
        let (indent, _, text) = &raw[*pos];
        if *indent < min_indent {
            break;
        }
        let indent = *indent;
        let text = text.clone();
        *pos += 1;

        let children_ordered = raw.get(*pos).is_some_and(|(next, ordered, _)| {
            *next > indent && *ordered && raw[*pos].0 > indent
        });
        let children = build_items(raw, pos, indent + 1);
        items.push(ListItem {
            text,
            children,
            children_ordered,
        });
    }
    items
}

fn is_table_separator(line: &str) -> bool {
    let trimmed = line.trim();
    if trimmed.is_empty() || !trimmed.contains('-') {
        return false;
    }
    trimmed
        .chars()
        .all(|c| matches!(c, '|' | '-' | ':' | ' '))
}

fn table_cells(line: &str) -> Vec<String> {
    let trimmed = line.trim();
    let trimmed = trimmed.strip_prefix('|').unwrap_or(trimmed);
    let trimmed = trimmed.strip_suffix('|').unwrap_or(trimmed);
    trimmed
        .split('|')
        .map(|cell| cell.trim().to_string())
        .collect()
}

/* ---------------------------------------------------------------------- */
/* Analyse du texte enrichi                                                */
/* ---------------------------------------------------------------------- */

fn parse_inline(text: &str) -> Vec<Inline> {
    let chars: Vec<char> = text.chars().collect();
    parse_inline_chars(&chars)
}

fn parse_inline_chars(chars: &[char]) -> Vec<Inline> {
    let mut out: Vec<Inline> = Vec::new();
    let mut buffer = String::new();
    let mut i = 0;

    while i < chars.len() {
        let current = chars[i];

        // HTML en ligne du contenu : `CO<sub>2</sub>`, `<sup>e</sup>`…
        if current == '<' {
            if let Some(next) = parse_html_inline(chars, i, &mut out, &mut buffer) {
                i = next;
                continue;
            }
        }

        // Échappement Markdown : `\*` affiche une étoile.
        if current == '\\'
            && i + 1 < chars.len()
            && "`*_{}[]()#+-.!>|~".contains(chars[i + 1])
        {
            buffer.push(chars[i + 1]);
            i += 2;
            continue;
        }

        if current == '`' {
            if let Some(end) = find_run(chars, i + 1, '`', 1) {
                flush(&mut buffer, &mut out);
                out.push(Inline::Code(chars[i + 1..end].iter().collect()));
                i = end + 1;
                continue;
            }
        }

        if current == '*'
            && chars.get(i + 1) == Some(&'*')
            && i + 2 < chars.len()
            && chars[i + 2] != ' '
        {
            if let Some(end) = find_run(chars, i + 2, '*', 2) {
                flush(&mut buffer, &mut out);
                out.push(Inline::Bold(parse_inline_chars(&chars[i + 2..end])));
                i = end + 2;
                continue;
            }
        }

        if current == '*'
            && chars.get(i + 1).is_some_and(|next| *next != ' ' && *next != '*')
        {
            if let Some(end) = find_run(chars, i + 1, '*', 1) {
                flush(&mut buffer, &mut out);
                out.push(Inline::Italic(parse_inline_chars(&chars[i + 1..end])));
                i = end + 1;
                continue;
            }
        }

        if current == '~' && chars.get(i + 1) == Some(&'~') && i + 2 < chars.len() {
            if let Some(end) = find_run(chars, i + 2, '~', 2) {
                flush(&mut buffer, &mut out);
                out.push(Inline::Strike(parse_inline_chars(&chars[i + 2..end])));
                i = end + 2;
                continue;
            }
        }

        // Image : `![légende](cible)`.
        if current == '!' && chars.get(i + 1) == Some(&'[') {
            if let Some((alt, src, next)) = link_target(chars, i + 1) {
                flush(&mut buffer, &mut out);
                out.push(Inline::Image { alt, src });
                i = next;
                continue;
            }
        }

        // Lien : `[libellé](cible)`.
        if current == '[' {
            if let Some((text, href, next)) = link_target(chars, i) {
                flush(&mut buffer, &mut out);
                out.push(Inline::Link { text, href });
                i = next;
                continue;
            }
        }

        buffer.push(current);
        i += 1;
    }

    flush(&mut buffer, &mut out);
    out
}

/// Balise HTML en ligne : renvoie la position après la balise, ou `None` si
/// ce n'est pas une balise reconnue (alors `<` reste du texte).
fn parse_html_inline(
    chars: &[char],
    start: usize,
    out: &mut Vec<Inline>,
    buffer: &mut String,
) -> Option<usize> {
    // Saut de ligne HTML.
    if starts_with(chars, start, "<br") {
        let end = (start..chars.len()).find(|index| chars[*index] == '>')?;
        buffer.push(' ');
        return Some(end + 1);
    }

    // Indice et exposant : on conserve le contenu et sa mise en forme.
    for (tag, subscript) in [("sub", true), ("sup", false)] {
        let open = format!("<{tag}>");
        if starts_with(chars, start, &open) {
            let closing = format!("</{tag}>");
            if let Some(end) = find_str(chars, start + open.chars().count(), &closing) {
                flush(buffer, out);
                let inner: String = chars[start + open.chars().count()..end].iter().collect();
                let nodes = parse_inline(&inner);
                out.push(if subscript {
                    Inline::Sub(nodes)
                } else {
                    Inline::Sup(nodes)
                });
                return Some(end + closing.chars().count());
            }
        }
    }

    // Autres balises de mise en forme connues : on garde le texte, sans la balise.
    let closing = chars.get(start + 1) == Some(&'/');
    let name_start = start + 1 + usize::from(closing);
    let mut name_end = name_start;
    while name_end < chars.len() && chars[name_end].is_ascii_alphanumeric() {
        name_end += 1;
    }
    let name: String = chars[name_start..name_end].iter().collect();
    if INLINE_TAGS.contains(&name.to_lowercase().as_str()) {
        let end = (name_end..chars.len()).find(|index| chars[*index] == '>')?;
        return Some(end + 1);
    }

    None
}

fn starts_with(chars: &[char], from: usize, needle: &str) -> bool {
    let needle: Vec<char> = needle.chars().collect();
    from + needle.len() <= chars.len() && chars[from..from + needle.len()] == needle[..]
}

fn find_str(chars: &[char], from: usize, needle: &str) -> Option<usize> {
    let needle: Vec<char> = needle.chars().collect();
    if needle.is_empty() {
        return None;
    }
    let mut index = from;
    while index + needle.len() <= chars.len() {
        if chars[index..index + needle.len()] == needle[..] {
            return Some(index);
        }
        index += 1;
    }
    None
}

fn flush(buffer: &mut String, out: &mut Vec<Inline>) {
    if !buffer.is_empty() {
        out.push(Inline::Text(std::mem::take(buffer)));
    }
}

/// Position d'une séquence de `length` caractères `needle` à partir de `from`.
fn find_run(chars: &[char], from: usize, needle: char, length: usize) -> Option<usize> {
    let mut index = from;
    while index + length <= chars.len() {
        if chars[index..index + length].iter().all(|c| *c == needle) {
            // Une séquence plus longue (ex. `**` dans `***`) reste valide.
            return Some(index);
        }
        index += 1;
    }
    None
}

/// `[libellé](cible)` : renvoie libellé, cible et position après la parenthèse.
fn link_target(chars: &[char], start: usize) -> Option<(String, String, usize)> {
    let close = (start + 1..chars.len()).find(|index| chars[*index] == ']')?;
    if chars.get(close + 1) != Some(&'(') {
        return None;
    }
    let end = (close + 2..chars.len()).find(|index| chars[*index] == ')')?;
    let text: String = chars[start + 1..close].iter().collect();
    let href: String = chars[close + 2..end].iter().collect();
    if text.trim().is_empty() || href.trim().is_empty() {
        return None;
    }
    Some((
        text.trim().to_string(),
        href.trim().to_string(),
        end + 1,
    ))
}

/* ---------------------------------------------------------------------- */
/* Rendu Dioxus                                                            */
/* ---------------------------------------------------------------------- */

/// Rendu d'un texte Markdown (chapitre complet ou fragment).
#[component]
pub fn Markdown(text: String) -> Element {
    let blocks = parse(&text);
    rsx! {
        div { class: "prose-k",
            for (index, block) in blocks.into_iter().enumerate() {
                BlockView { key: "{index}", block: block }
            }
        }
    }
}

#[component]
fn BlockView(block: Block) -> Element {
    match block {
        Block::Heading { level, text, id } => match level {
            1 => rsx! {
                h1 { id: "{id}", {inline(&text)} }
            },
            2 => rsx! {
                h2 { id: "{id}", {inline(&text)} }
            },
            3 => rsx! {
                h3 { id: "{id}", {inline(&text)} }
            },
            _ => rsx! {
                h4 { id: "{id}", {inline(&text)} }
            },
        },

        Block::Paragraph(text) => rsx! {
            p { {inline(&text)} }
        },

        Block::Code { lang, code } => {
            let class = if lang.is_empty() {
                String::new()
            } else {
                format!("language-{lang}")
            };
            rsx! {
                pre {
                    code { class: "{class}", "{code}" }
                }
            }
        }

        Block::List { ordered, items } => rsx! {
            ListView { ordered: ordered, items: items }
        },

        Block::Table { head, rows } => rsx! {
            div { class: "prose-table",
                table {
                    thead {
                        tr {
                            for (index, cell) in head.iter().enumerate() {
                                th { key: "{index}", {inline(cell)} }
                            }
                        }
                    }
                    tbody {
                        for (row_index, row) in rows.into_iter().enumerate() {
                            tr { key: "{row_index}",
                                for (cell_index, cell) in row.iter().enumerate() {
                                    td { key: "{cell_index}", {inline(cell)} }
                                }
                            }
                        }
                    }
                }
            }
        },

        Block::Quote(blocks) => rsx! {
            blockquote {
                for (index, inner) in blocks.into_iter().enumerate() {
                    BlockView { key: "{index}", block: inner }
                }
            }
        },

        Block::Rule => rsx! {
            hr {}
        },

        Block::Details { summary, blocks } => rsx! {
            div { class: "prose-details",
                div { class: "prose-details-head",
                    span { class: "prose-details-icon", "✓" }
                    span { {inline(&summary)} }
                }
                div { class: "prose-details-body",
                    for (index, inner) in blocks.into_iter().enumerate() {
                        BlockView { key: "{index}", block: inner }
                    }
                }
            }
        },

        Block::Callout {
            kind,
            title,
            blocks,
        } => rsx! {
            CalloutView { kind: kind, title: title, blocks: blocks }
        },
    }
}

#[component]
fn CalloutView(kind: CalloutKind, title: String, blocks: Vec<Block>) -> Element {
    rsx! {
        aside { class: "callout is-{kind.slug()}",
            div { class: "callout-head",
                span { class: "callout-badge",
                    span { class: "callout-emoji", "{kind.emoji()}" }
                    "{kind.label()}"
                }
                if !title.is_empty() {
                    span { class: "callout-title", {inline(&title)} }
                }
            }
            div { class: "callout-body",
                for (index, block) in blocks.into_iter().enumerate() {
                    BlockView { key: "{index}", block: block }
                }
            }
        }
    }
}

#[component]
fn ListView(ordered: bool, items: Vec<ListItem>) -> Element {
    if ordered {
        rsx! {
            ol {
                for (index, item) in items.into_iter().enumerate() {
                    ListItemView { key: "{index}", item: item }
                }
            }
        }
    } else {
        rsx! {
            ul {
                for (index, item) in items.into_iter().enumerate() {
                    ListItemView { key: "{index}", item: item }
                }
            }
        }
    }
}

#[component]
fn ListItemView(item: ListItem) -> Element {
    rsx! {
        li {
            {inline(&item.text)}
            if !item.children.is_empty() {
                ListView { ordered: item.children_ordered, items: item.children }
            }
        }
    }
}

/// Rendu d'un fragment de texte enrichi.
fn inline(text: &str) -> Element {
    let nodes = parse_inline(text);
    rsx! {
        for (index, node) in nodes.into_iter().enumerate() {
            InlineView { key: "{index}", node: node }
        }
    }
}

#[component]
fn InlineView(node: Inline) -> Element {
    match node {
        Inline::Text(text) => rsx! {
            "{text}"
        },
        Inline::Code(code) => rsx! {
            code { "{code}" }
        },
        Inline::Bold(children) => rsx! {
            strong {
                for (index, child) in children.into_iter().enumerate() {
                    InlineView { key: "{index}", node: child }
                }
            }
        },
        Inline::Italic(children) => rsx! {
            em {
                for (index, child) in children.into_iter().enumerate() {
                    InlineView { key: "{index}", node: child }
                }
            }
        },
        Inline::Strike(children) => rsx! {
            del {
                for (index, child) in children.into_iter().enumerate() {
                    InlineView { key: "{index}", node: child }
                }
            }
        },
        Inline::Sub(children) => rsx! {
            sub {
                for (index, child) in children.into_iter().enumerate() {
                    InlineView { key: "{index}", node: child }
                }
            }
        },
        Inline::Sup(children) => rsx! {
            sup {
                for (index, child) in children.into_iter().enumerate() {
                    InlineView { key: "{index}", node: child }
                }
            }
        },
        Inline::Link { text, href } => {
            if href.starts_with("http") {
                rsx! {
                    a { href: "{href}", target: "_blank", rel: "noreferrer", "{text}" }
                }
            } else {
                // Les figures du site (`/figures/*.svg`) ne sont pas embarquées :
                // on garde leur légende lisible plutôt qu'un lien mort.
                rsx! {
                    span { class: "md-ref", "{text}" }
                }
            }
        },
        Inline::Image { alt, src } => {
            if src.starts_with("http") {
                rsx! {
                    img { class: "md-img", src: "{src}", alt: "{alt}", loading: "lazy" }
                }
            } else {
                // Figure du site non embarquée : la légende reste lisible.
                rsx! {
                    span { class: "md-ref is-figure",
                        span { class: "md-ref-icon", "🖼" }
                        "{alt}"
                    }
                }
            }
        }
    }
}

/* ---------------------------------------------------------------------- */
/* Tests                                                                   */
/* ---------------------------------------------------------------------- */

#[cfg(test)]
mod tests {
    use super::*;

    fn paragraph_text(block: &Block) -> Option<&str> {
        match block {
            Block::Paragraph(text) => Some(text),
            _ => None,
        }
    }

    #[test]
    fn callouts_are_extracted_with_their_body() {
        let blocks = parse(
            "Intro\n\n:::retenir À retenir absolument\nLes commandes **DDL** valident.\n:::\n\nFin",
        );
        assert_eq!(blocks.len(), 3);
        match &blocks[1] {
            Block::Callout {
                kind,
                title,
                blocks,
            } => {
                assert_eq!(*kind, CalloutKind::Retenir);
                assert_eq!(title, "À retenir absolument");
                assert_eq!(paragraph_text(&blocks[0]), Some("Les commandes **DDL** valident."));
            }
            other => panic!("cadre attendu, obtenu {other:?}"),
        }
        // Aucune ligne de balise ne fuit dans le texte.
        for block in &blocks {
            if let Some(text) = paragraph_text(block) {
                assert!(!text.contains(":::"), "balise non extraite : {text}");
            }
        }
    }

    #[test]
    fn tables_lists_and_code_are_structured() {
        let markdown = "\
| Famille | Rôle |
|---|---|
| **LDD** | structure |
| `SELECT` | lecture |

- premier
- second
   - imbriqué
1. un
2. deux

```sql
SELECT 1 FROM dual;
```
";
        let blocks = parse(markdown);
        match &blocks[0] {
            Block::Table { head, rows } => {
                assert_eq!(head, &["Famille".to_string(), "Rôle".to_string()]);
                assert_eq!(rows.len(), 2);
                assert_eq!(rows[1][0], "`SELECT`");
            }
            other => panic!("tableau attendu, obtenu {other:?}"),
        }

        match &blocks[1] {
            Block::List { ordered, items } => {
                assert!(!ordered);
                assert_eq!(items.len(), 2);
                assert_eq!(items[1].children.len(), 1);
                assert_eq!(items[1].children[0].text, "imbriqué");
            }
            other => panic!("liste attendue, obtenu {other:?}"),
        }

        match &blocks[2] {
            Block::List { ordered, items } => {
                assert!(ordered);
                assert_eq!(items.len(), 2);
            }
            other => panic!("liste ordonnée attendue, obtenu {other:?}"),
        }

        match &blocks[3] {
            Block::Code { lang, code } => {
                assert_eq!(lang, "sql");
                assert_eq!(code, "SELECT 1 FROM dual;");
            }
            other => panic!("bloc de code attendu, obtenu {other:?}"),
        }
    }

    #[test]
    fn details_and_inline_html_are_decoded() {
        let blocks = parse(
            "**Exercice 1.** Combien ?\n\n<details>\n<summary>Voir le corrigé</summary>\n\nUn fichier (`-`).\n\n</details>\n",
        );
        match &blocks[1] {
            Block::Details { summary, blocks } => {
                assert_eq!(summary, "Voir le corrigé");
                assert_eq!(paragraph_text(&blocks[0]), Some("Un fichier (`-`)."));
            }
            other => panic!("corrigé attendu, obtenu {other:?}"),
        }

        let formula = parse_inline("CO<sub>2</sub> et 2<sup>n</sup>");
        assert!(formula
            .iter()
            .any(|node| matches!(node, Inline::Sub(_))));
        assert!(formula
            .iter()
            .any(|node| matches!(node, Inline::Sup(_))));
        for node in formula {
            if let Inline::Text(text) = node {
                assert!(!text.contains('<'), "balise restée dans : {text}");
            }
        }
    }

    #[test]
    fn inline_markup_is_decoded() {
        let nodes = parse_inline("Un **administrateur** *précis* avec `COMMIT` [figures](/figures/x.svg)");
        assert!(matches!(nodes[0], Inline::Text(_)));
        assert!(nodes.iter().any(|node| matches!(node, Inline::Bold(_))));
        assert!(nodes.iter().any(|node| matches!(node, Inline::Italic(_))));
        assert!(nodes
            .iter()
            .any(|node| matches!(node, Inline::Code(code) if code == "COMMIT")));
        assert!(nodes.iter().any(|node| matches!(
            node,
            Inline::Link { href, .. } if href == "/figures/x.svg"
        )));

        // Les astérisques isolés et les tirets ne deviennent pas de l'italique.
        let plain = parse_inline("2 * 3 = 6 et a_b_c");
        assert_eq!(plain, vec![Inline::Text("2 * 3 = 6 et a_b_c".to_string())]);

        // Une figure `![légende](cible)` ne laisse pas de « ! » orphelin.
        let figure = parse_inline("![Schéma](/figures/x.svg)");
        assert_eq!(
            figure,
            vec![Inline::Image {
                alt: "Schéma".to_string(),
                src: "/figures/x.svg".to_string(),
            }]
        );
    }

    #[test]
    fn headings_get_unique_anchors_and_an_outline() {
        let blocks = parse("## 2.1 Droits d'accès\n\n### CO<sub>2</sub>\n\n## 2.1 Droits d'accès\n");
        let ids: Vec<String> = blocks
            .iter()
            .filter_map(|block| match block {
                Block::Heading { id, .. } => Some(id.clone()),
                _ => None,
            })
            .collect();
        assert_eq!(ids, vec!["21-droits-daccès", "co2", "21-droits-daccès-1"]);

        let sections = outline("## Alpha\n\ntexte\n\n### Beta **fort**\n\n#### Ignoré\n");
        assert_eq!(sections.len(), 2);
        assert_eq!(sections[0].id, "alpha");
        assert_eq!(sections[1].level, 3);
        assert_eq!(sections[1].text, "Beta fort");
    }

    #[test]
    fn every_chapter_in_the_content_renders() {
        // Invariant : le contenu peut grandir, chaque chapitre doit rester lisible.
        for module in akademia_content::MODULES {
            for chapter in module.chapters() {
                let text = module
                    .chapter_text(&chapter.file)
                    .unwrap_or_else(|| panic!("{} introuvable", chapter.file));
                let blocks = parse(text);
                assert!(!blocks.is_empty(), "{} vide", chapter.file);
                assert!(
                    blocks
                        .iter()
                        .any(|block| matches!(block, Block::Heading { .. })),
                    "{} sans titre",
                    chapter.file
                );

                // Chaque chapitre a un sommaire utilisable : ancres non vides
                // et uniques, sinon le sommaire renverrait au mauvais endroit.
                let sections = outline(text);
                assert!(!sections.is_empty(), "{} sans section", chapter.file);
                let mut ids = std::collections::HashSet::new();
                for section in &sections {
                    assert!(
                        !section.id.is_empty() && !section.text.is_empty(),
                        "{} : section sans ancre",
                        chapter.file
                    );
                    assert!(ids.insert(section.id.clone()), "{} : ancre en double", chapter.file);
                }

                for block in &blocks {
                    if let Some(plain) = paragraph_text(block) {
                        assert!(
                            !plain.contains(":::"),
                            "{} : balise de cadre non extraite",
                            chapter.file
                        );
                        // Le texte des blocs reste du Markdown : c'est le rendu
                        // en ligne qui doit avoir tout décodé.
                        for node in parse_inline(plain) {
                            if let Inline::Text(text) = node {
                                assert!(
                                    !text.contains("![") && !text.contains("]("),
                                    "{} : image ou lien non décodé -> {text}",
                                    chapter.file
                                );
                                assert!(
                                    !text.contains("<summary")
                                        && !text.contains("</details>")
                                        && !text.contains("<sub>")
                                        && !text.contains("<sup>"),
                                    "{} : balise HTML non décodée -> {text}",
                                    chapter.file
                                );
                            }
                        }
                    }
                }
            }
        }
    }
}
