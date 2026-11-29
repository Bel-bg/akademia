//! Étapes de formations et de quêtes, typées.
//!
//! Miroir fidèle de `frontend/src/lib/types.ts` : les étapes sont des énumérations
//! étiquetées par `type` (formations) ou `kind` (quêtes), et les critères
//! d'acceptation par `t`. Une étape dont l'étiquette est inconnue n'interrompt pas
//! la lecture : elle tombe dans la variante `Unknown`, ce qui permet à une version
//! plus ancienne de l'application de lire un contenu plus récent.

use std::fmt;

use serde::{Deserialize, Serialize, Serializer};

// ---------- Valeurs de cellules ----------

/// Valeur d'une cellule SQL ou d'une réponse attendue (`string | number | null`).
#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(untagged)]
pub enum QuestCell {
    Null,
    Number(f64),
    Text(String),
}

// Sérialisation manuelle : un entier reste un entier (`12`, et non `12.0`).
impl Serialize for QuestCell {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        match self {
            QuestCell::Null => serializer.serialize_unit(),
            QuestCell::Number(value) if value.fract() == 0.0 && value.abs() < 1e15 => {
                serializer.serialize_i64(*value as i64)
            }
            QuestCell::Number(value) => serializer.serialize_f64(*value),
            QuestCell::Text(text) => serializer.serialize_str(text),
        }
    }
}

impl QuestCell {
    /// Texte comparable d'une cellule (les nombres sont rendus sans `.0` inutile).
    pub fn as_text(&self) -> String {
        match self {
            QuestCell::Null => String::new(),
            QuestCell::Number(value) => format_number(*value),
            QuestCell::Text(text) => text.clone(),
        }
    }
}

impl Default for QuestCell {
    fn default() -> Self {
        QuestCell::Null
    }
}

impl fmt::Display for QuestCell {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            QuestCell::Null => f.write_str("∅"),
            QuestCell::Number(value) => f.write_str(&format_number(*value)),
            QuestCell::Text(text) => f.write_str(text),
        }
    }
}

fn format_number(value: f64) -> String {
    if value.fract() == 0.0 && value.abs() < 1e15 {
        format!("{}", value as i64)
    } else {
        format!("{value}")
    }
}

// ---------- Formations ----------

/// Condition déclarative vérifiée après une commande d'un atelier terminal.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct TerminalCheck {
    /// Expression régulière testée sur la dernière commande tapée.
    pub command_pattern: Option<String>,
    /// La dernière commande doit (ou ne doit pas) avoir produit une erreur.
    pub must_error: Option<bool>,
    /// Répertoire courant attendu.
    pub cwd: Option<String>,
    /// Un fichier/dossier doit exister à ce chemin.
    pub file_present: Option<String>,
    /// Un fichier/dossier ne doit plus exister à ce chemin.
    pub file_absent: Option<String>,
    /// Contenu exact attendu (après trim).
    pub file_equals: Option<PathValue>,
    /// Le fichier doit contenir cette sous-chaîne.
    pub file_contains: Option<PathValue>,
    /// Mode (droits) exact attendu, en octal à 3 chiffres.
    pub file_mode: Option<PathValue>,
}

impl TerminalCheck {
    /// Vrai si la condition n'impose rien : un atelier ne doit jamais en contenir.
    pub fn is_empty(&self) -> bool {
        self.command_pattern.is_none()
            && self.must_error.is_none()
            && self.cwd.is_none()
            && self.file_present.is_none()
            && self.file_absent.is_none()
            && self.file_equals.is_none()
            && self.file_contains.is_none()
            && self.file_mode.is_none()
    }
}

/// Chemin et valeur attendue (contenu ou mode d'un fichier).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct PathValue {
    pub path: String,
    pub value: String,
}

/// Mission d'un atelier terminal.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct TerminalMission {
    /// Énoncé de la mission.
    pub prompt: String,
    /// Indice révélé après un échec.
    pub hint: Option<String>,
    /// Explication affichée une fois la mission réussie.
    pub explain: String,
    pub check: TerminalCheck,
}

/// Étape d'une leçon de formation (discriminant : `type`).
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "lowercase")]
pub enum FormationStep {
    /// Message du coach dans son nuage de dialogue.
    Say {
        text: String,
        mood: Option<String>,
    },
    /// Bloc de code ou de données affiché tel quel.
    Code {
        sql: String,
        title: Option<String>,
        lang: Option<String>,
        note: Option<String>,
    },
    /// Question à choix unique.
    Choice {
        q: String,
        options: Vec<String>,
        answer: usize,
        explain: String,
    },
    /// Renvoi vers une formation à faire avant celle-ci.
    Prereq {
        formation: String,
        #[serde(rename = "moduleId")]
        module_id: Option<String>,
        why: Option<String>,
    },
    /// Exercice SQL corrigé par comparaison tolérante.
    Exercise {
        q: String,
        solution: String,
        explain: String,
        #[serde(default)]
        hints: Vec<String>,
        #[serde(default)]
        accept: Vec<String>,
        table: Option<String>,
        placeholder: Option<String>,
        #[serde(rename = "caseSensitive")]
        case_sensitive: Option<bool>,
    },
    /// Atelier de commandes dans le mini-terminal simulé.
    Terminal {
        missions: Vec<TerminalMission>,
        intro: Option<String>,
    },
    /// Étape d'un type ajouté au contenu après cette version.
    #[serde(other)]
    Unknown,
}

impl FormationStep {
    /// Nom du type d'étape tel qu'il apparaît dans le contenu.
    pub fn type_name(&self) -> &'static str {
        match self {
            FormationStep::Say { .. } => "say",
            FormationStep::Code { .. } => "code",
            FormationStep::Choice { .. } => "choice",
            FormationStep::Prereq { .. } => "prereq",
            FormationStep::Exercise { .. } => "exercise",
            FormationStep::Terminal { .. } => "terminal",
            FormationStep::Unknown => "unknown",
        }
    }

    /// Étapes qui attendent une réponse de l'étudiant (et comptent pour le résumé).
    pub fn is_interactive(&self) -> bool {
        matches!(
            self,
            FormationStep::Choice { .. }
                | FormationStep::Exercise { .. }
                | FormationStep::Terminal { .. }
        )
    }
}

// ---------- Quêtes ----------

/// Critères SQL, évalués sur l'état de la base ou sur ce qui a été exécuté.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "t", rename_all = "camelCase")]
pub enum SqlCheck {
    Table {
        label: String,
        name: String,
        #[serde(default)]
        columns: Option<Vec<TableColumn>>,
        #[serde(default)]
        pk: Option<Vec<String>>,
        #[serde(default)]
        fks: Option<Vec<ForeignKey>>,
        #[serde(default)]
        unique: Option<Vec<Vec<String>>>,
        #[serde(default)]
        checks: Option<u32>,
    },
    Query {
        label: String,
        sql: String,
        #[serde(default)]
        scalar: Option<QuestCell>,
        #[serde(default)]
        rows: Option<Vec<Vec<QuestCell>>>,
        #[serde(default)]
        ordered: Option<bool>,
        #[serde(default)]
        committed: Option<bool>,
    },
    Result {
        label: String,
        rows: Vec<Vec<QuestCell>>,
        #[serde(default)]
        ordered: Option<bool>,
    },
    Error {
        label: String,
        code: String,
    },
    Ran {
        label: String,
        pattern: String,
    },
    Autoid {
        label: String,
        table: String,
        #[serde(default)]
        column: Option<String>,
        #[serde(default)]
        sequence: Option<String>,
    },
    Committed {
        label: String,
    },
}

/// Colonne attendue dans une table.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct TableColumn {
    pub name: String,
    #[serde(rename = "type")]
    pub kind: Option<String>,
    pub not_null: Option<bool>,
}

/// Clé étrangère attendue dans une table.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct ForeignKey {
    pub cols: Vec<String>,
    #[serde(rename = "ref")]
    pub reference: String,
}

/// Critères du mini-terminal simulé.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "t", rename_all = "camelCase")]
pub enum ShellCheck {
    Cwd {
        label: String,
        path: String,
    },
    Ran {
        label: String,
        pattern: String,
        #[serde(default, rename = "mustError")]
        must_error: Option<bool>,
    },
    FilePresent {
        label: String,
        path: String,
    },
    FileAbsent {
        label: String,
        path: String,
    },
    FileEquals {
        label: String,
        path: String,
        value: String,
    },
    FileContains {
        label: String,
        path: String,
        value: String,
    },
    FileMode {
        label: String,
        path: String,
        value: String,
    },
    UserExists {
        label: String,
        name: String,
    },
    UserInGroup {
        label: String,
        name: String,
        group: String,
    },
    PackageInstalled {
        label: String,
        name: String,
    },
    PackageAbsent {
        label: String,
        name: String,
    },
    CronEmpty {
        label: String,
    },
    CronContains {
        label: String,
        pattern: String,
    },
}

/// Critères du réseau simulé (étapes `cli`).
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "t", rename_all = "camelCase")]
pub enum NetCheck {
    Ping {
        label: String,
        from: String,
        to: String,
        #[serde(default)]
        expect: Option<bool>,
    },
    Tcp {
        label: String,
        from: String,
        to: String,
        port: u32,
        expect: TcpExpect,
    },
    Iface {
        label: String,
        device: String,
        name: String,
        #[serde(default)]
        ip: Option<String>,
        #[serde(default)]
        up: Option<bool>,
        #[serde(default)]
        desc: Option<String>,
    },
    Hostip {
        label: String,
        device: String,
        #[serde(default, rename = "in")]
        in_network: Option<String>,
        #[serde(default)]
        gw: Option<String>,
    },
    Vlan {
        label: String,
        device: String,
        id: u32,
        #[serde(default)]
        name: Option<String>,
        #[serde(default)]
        ports: Option<Vec<String>>,
        #[serde(default)]
        absent: Option<bool>,
    },
    Port {
        label: String,
        device: String,
        name: String,
        #[serde(default)]
        mode: Option<PortMode>,
        #[serde(default)]
        vlan: Option<u32>,
        #[serde(default)]
        allowed: Option<Vec<u32>>,
        #[serde(default)]
        native: Option<u32>,
        #[serde(default)]
        up: Option<bool>,
    },
    Route {
        label: String,
        device: String,
        prefix: String,
        #[serde(default)]
        code: Option<String>,
        #[serde(default)]
        via: Option<String>,
        #[serde(default)]
        absent: Option<bool>,
    },
    Ospf {
        label: String,
        device: String,
        neighbors: u32,
    },
    Cfg {
        label: String,
        device: String,
        pattern: String,
        #[serde(default)]
        absent: Option<bool>,
    },
    Ran {
        label: String,
        #[serde(default)]
        device: Option<String>,
        pattern: String,
    },
    Nat {
        label: String,
        device: String,
        min: u32,
    },
}

/// Résultat attendu d'une sonde TCP.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum TcpExpect {
    Open,
    Closed,
    Filtered,
}

/// Mode d'un port de commutateur.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PortMode {
    Access,
    Trunk,
}

/// Critère de revue de code (PL/SQL, fichier de configuration).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Review {
    pub label: String,
    /// Expression régulière cherchée dans le source normalisé.
    pub pattern: String,
}

/// Document fourni avec une étape `fields` (trame, journal, tableau).
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum QuestArtifact {
    Hex {
        title: String,
        hex: String,
        #[serde(default)]
        caption: Option<String>,
    },
    Text {
        title: String,
        text: String,
    },
    Table {
        title: String,
        columns: Vec<String>,
        rows: Vec<Vec<String>>,
    },
    /// Document d'un type ajouté au contenu après cette version.
    #[serde(other)]
    Unknown,
}

/// Réponse à saisir dans une étape `fields`.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct QuestField {
    pub id: String,
    pub label: String,
    pub answer: QuestCell,
    /// Écritures équivalentes acceptées.
    #[serde(default)]
    pub accept: Option<Vec<QuestCell>>,
    pub unit: Option<String>,
    /// Tolérance pour une réponse numérique.
    pub tol: Option<f64>,
    pub placeholder: Option<String>,
}

impl QuestField {
    /// Toutes les écritures acceptées, réponse attendue comprise.
    pub fn accepted(&self) -> Vec<&QuestCell> {
        let mut list: Vec<&QuestCell> = vec![&self.answer];
        if let Some(extra) = &self.accept {
            list.extend(extra.iter());
        }
        list
    }
}

/// Bloc de configuration d'un équipement (étape `cli`).
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct CliBlock {
    pub device: String,
    pub lines: Vec<String>,
}

/// Étape d'une quête (discriminant : `kind`).
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum QuestStep {
    /// Requête SQL exécutée dans la session Oracle simulée.
    Sql {
        id: String,
        title: String,
        task: String,
        explain: String,
        solution: String,
        checks: Vec<SqlCheck>,
        #[serde(default)]
        hints: Vec<String>,
    },
    /// Code PL/SQL relu par des motifs (le simulateur ne l'exécute pas).
    Plsql {
        id: String,
        title: String,
        task: String,
        explain: String,
        solution: String,
        review: Vec<Review>,
        #[serde(default)]
        hints: Vec<String>,
        #[serde(default)]
        template: Option<String>,
    },
    /// Diagnostic à choix unique.
    Choice {
        id: String,
        title: String,
        task: String,
        explain: String,
        options: Vec<String>,
        answer: usize,
        #[serde(default)]
        hints: Vec<String>,
    },
    /// Commandes dans le mini-terminal Linux simulé.
    Shell {
        id: String,
        title: String,
        task: String,
        explain: String,
        solution: String,
        checks: Vec<ShellCheck>,
        #[serde(default)]
        hints: Vec<String>,
    },
    /// Configuration d'équipements réseau réels (consoles simulées).
    Cli {
        id: String,
        title: String,
        task: String,
        explain: String,
        /// Équipements dont la console est proposée (le premier est ouvert).
        devices: Vec<String>,
        checks: Vec<NetCheck>,
        solution: Vec<CliBlock>,
        #[serde(default)]
        hints: Vec<String>,
    },
    /// Réponses à saisir à partir d'un document.
    Fields {
        id: String,
        title: String,
        task: String,
        explain: String,
        solution: String,
        fields: Vec<QuestField>,
        #[serde(default)]
        artifact: Option<Vec<QuestArtifact>>,
        #[serde(default)]
        hints: Vec<String>,
    },
    /// Fichier de configuration à écrire, relu par des motifs.
    Config {
        id: String,
        title: String,
        task: String,
        explain: String,
        filename: String,
        solution: String,
        review: Vec<Review>,
        #[serde(default)]
        hints: Vec<String>,
        #[serde(default)]
        template: Option<String>,
    },
    /// Étape d'un type ajouté au contenu après cette version.
    #[serde(other)]
    Unknown,
}

impl QuestStep {
    /// Nom du type d'étape tel qu'il apparaît dans le contenu.
    pub fn kind(&self) -> &'static str {
        match self {
            QuestStep::Sql { .. } => "sql",
            QuestStep::Plsql { .. } => "plsql",
            QuestStep::Choice { .. } => "choice",
            QuestStep::Shell { .. } => "shell",
            QuestStep::Cli { .. } => "cli",
            QuestStep::Fields { .. } => "fields",
            QuestStep::Config { .. } => "config",
            QuestStep::Unknown => "unknown",
        }
    }

    /// Identifiant de l'étape (chaîne vide pour une étape inconnue).
    pub fn id(&self) -> &str {
        match self {
            QuestStep::Sql { id, .. }
            | QuestStep::Plsql { id, .. }
            | QuestStep::Choice { id, .. }
            | QuestStep::Shell { id, .. }
            | QuestStep::Cli { id, .. }
            | QuestStep::Fields { id, .. }
            | QuestStep::Config { id, .. } => id,
            QuestStep::Unknown => "",
        }
    }

    /// Titre affiché en en-tête de l'étape.
    pub fn title(&self) -> &str {
        match self {
            QuestStep::Sql { title, .. }
            | QuestStep::Plsql { title, .. }
            | QuestStep::Choice { title, .. }
            | QuestStep::Shell { title, .. }
            | QuestStep::Cli { title, .. }
            | QuestStep::Fields { title, .. }
            | QuestStep::Config { title, .. } => title,
            QuestStep::Unknown => "",
        }
    }

    /// Consigne du ticket (Markdown léger).
    pub fn task(&self) -> &str {
        match self {
            QuestStep::Sql { task, .. }
            | QuestStep::Plsql { task, .. }
            | QuestStep::Choice { task, .. }
            | QuestStep::Shell { task, .. }
            | QuestStep::Cli { task, .. }
            | QuestStep::Fields { task, .. }
            | QuestStep::Config { task, .. } => task,
            QuestStep::Unknown => "",
        }
    }

    /// Ce qu'il faut retenir une fois l'étape réussie.
    pub fn explain(&self) -> &str {
        match self {
            QuestStep::Sql { explain, .. }
            | QuestStep::Plsql { explain, .. }
            | QuestStep::Choice { explain, .. }
            | QuestStep::Shell { explain, .. }
            | QuestStep::Cli { explain, .. }
            | QuestStep::Fields { explain, .. }
            | QuestStep::Config { explain, .. } => explain,
            QuestStep::Unknown => "",
        }
    }

    /// Indices disponibles à la demande.
    pub fn hints(&self) -> &[String] {
        match self {
            QuestStep::Sql { hints, .. }
            | QuestStep::Plsql { hints, .. }
            | QuestStep::Choice { hints, .. }
            | QuestStep::Shell { hints, .. }
            | QuestStep::Cli { hints, .. }
            | QuestStep::Fields { hints, .. }
            | QuestStep::Config { hints, .. } => hints,
            QuestStep::Unknown => &[],
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn step<T: serde::de::DeserializeOwned>(json: &str) -> T {
        serde_json::from_str(json).expect("étape illisible")
    }

    fn round_trip<T>(value: &T)
    where
        T: Serialize + serde::de::DeserializeOwned + PartialEq + std::fmt::Debug,
    {
        let json = serde_json::to_string(value).expect("sérialisation");
        let back: T = serde_json::from_str(&json).expect("relecture");
        assert_eq!(&back, value);
    }

    #[test]
    fn formation_steps_parse_every_variant() {
        let say: FormationStep = step(r#"{"type":"say","text":"Bonjour","mood":"happy"}"#);
        assert_eq!(
            say,
            FormationStep::Say {
                text: "Bonjour".into(),
                mood: Some("happy".into())
            }
        );
        assert!(!say.is_interactive());

        let code: FormationStep =
            step(r#"{"type":"code","sql":"SELECT 1","lang":"sql","title":"Essai"}"#);
        match &code {
            FormationStep::Code { sql, note, .. } => {
                assert_eq!(sql, "SELECT 1");
                assert!(note.is_none());
            }
            other => panic!("attendu code, trouvé {}", other.type_name()),
        }

        let choice: FormationStep = step(
            r#"{"type":"choice","q":"Combien ?","options":["1","2"],"answer":1,"explain":"Deux"}"#,
        );
        match &choice {
            FormationStep::Choice { options, answer, .. } => {
                assert_eq!(options.len(), 2);
                assert_eq!(*answer, 1);
            }
            other => panic!("attendu choice, trouvé {}", other.type_name()),
        }
        assert!(choice.is_interactive());

        let prereq: FormationStep =
            step(r#"{"type":"prereq","formation":"tubes","why":"Les bases"}"#);
        match &prereq {
            FormationStep::Prereq {
                formation,
                module_id,
                why,
            } => {
                assert_eq!(formation, "tubes");
                assert!(module_id.is_none());
                assert_eq!(why.as_deref(), Some("Les bases"));
            }
            other => panic!("attendu prereq, trouvé {}", other.type_name()),
        }

        // `hints` et `accept` peuvent manquer ; la casse est optionnelle.
        let exercise: FormationStep = step(
            r#"{"type":"exercise","q":"UPPER","solution":"SELECT UPPER(n) FROM t;","explain":"MAJ","hints":["UPPER(col)"],"accept":["select upper(n) from t;"],"caseSensitive":true}"#,
        );
        match &exercise {
            FormationStep::Exercise {
                hints,
                accept,
                case_sensitive,
                table,
                ..
            } => {
                assert_eq!(hints.len(), 1);
                assert_eq!(accept.len(), 1);
                assert_eq!(*case_sensitive, Some(true));
                assert!(table.is_none());
            }
            other => panic!("attendu exercise, trouvé {}", other.type_name()),
        }

        let terminal: FormationStep = step(
            r#"{"type":"terminal","intro":"Range tes fichiers","missions":[{"prompt":"Va dans ~/projets","hint":"cd projets","explain":"cd","check":{"cwd":"~/projets"}}]}"#,
        );
        match &terminal {
            FormationStep::Terminal { missions, intro } => {
                assert_eq!(intro.as_deref(), Some("Range tes fichiers"));
                assert_eq!(missions.len(), 1);
                assert_eq!(missions[0].check.cwd.as_deref(), Some("~/projets"));
                assert!(!missions[0].check.is_empty());
            }
            other => panic!("attendu terminal, trouvé {}", other.type_name()),
        }
        assert!(terminal.is_interactive());

        for value in [&say, &code, &choice, &prereq, &exercise, &terminal] {
            round_trip(value);
        }
    }

    #[test]
    fn quest_steps_parse_every_variant() {
        let sql: QuestStep = step(
            r#"{"kind":"sql","id":"s1","title":"Table","task":"Crée la table","explain":"DDL","hints":["CREATE"],
                "solution":"CREATE TABLE t (id NUMBER);",
                "checks":[{"t":"table","label":"table t","name":"t","columns":[{"name":"id","type":"NUMBER","notNull":true}],"pk":["id"],"fks":[{"cols":["x"],"ref":"u"}]},
                          {"t":"query","label":"lignes","sql":"SELECT COUNT(*) FROM t","scalar":0},
                          {"t":"result","label":"résultat","rows":[["a",2,null]],"ordered":true},
                          {"t":"error","label":"erreur","code":"ORA-00942"},
                          {"t":"ran","label":"exécuté","pattern":"create\\s+table"},
                          {"t":"autoid","label":"auto","table":"t","column":"id"},
                          {"t":"committed","label":"validé"}]}"#,
        );
        match &sql {
            QuestStep::Sql { checks, solution, .. } => {
                assert_eq!(checks.len(), 7);
                assert!(matches!(checks[0], SqlCheck::Table { .. }));
                assert!(matches!(checks[3], SqlCheck::Error { .. }));
                assert!(matches!(checks[6], SqlCheck::Committed { .. }));
                assert_eq!(sql.kind(), "sql");
                assert_eq!(sql.id(), "s1");
                assert_eq!(sql.task(), "Crée la table");
                assert_eq!(sql.explain(), "DDL");
                assert_eq!(sql.hints().len(), 1);
                assert!(solution.contains("CREATE TABLE"));
            }
            other => panic!("attendu sql, trouvé {}", other.kind()),
        }
        round_trip(&sql);

        let plsql: QuestStep = step(
            r#"{"kind":"plsql","id":"p1","title":"Proc","task":"Écris la procédure","explain":"Curseur",
                "template":"CREATE OR REPLACE PROCEDURE p IS BEGIN NULL; END;",
                "review":[{"label":"curseur explicite","pattern":"cursor\\s+"}],
                "solution":"CREATE OR REPLACE PROCEDURE p IS CURSOR c IS SELECT 1 FROM dual; BEGIN NULL; END;"}"#,
        );
        match &plsql {
            QuestStep::Plsql {
                review, template, ..
            } => {
                assert_eq!(review.len(), 1);
                assert!(template.is_some());
            }
            other => panic!("attendu plsql, trouvé {}", other.kind()),
        }
        round_trip(&plsql);

        let choice: QuestStep = step(
            r#"{"kind":"choice","id":"c1","title":"Diag","task":"Que faire ?","explain":"Rollback","options":["COMMIT","ROLLBACK"],"answer":1}"#,
        );
        match &choice {
            QuestStep::Choice { answer, options, .. } => {
                assert_eq!(*answer, 1);
                assert!(*answer < options.len());
            }
            other => panic!("attendu choice, trouvé {}", other.kind()),
        }
        round_trip(&choice);

        let shell: QuestStep = step(
            r#"{"kind":"shell","id":"h1","title":"Droits","task":"chmod 600","explain":"Droits",
                "solution":"chmod 600 notes.txt",
                "checks":[{"t":"cwd","label":"dossier","path":"~/projets"},
                          {"t":"ran","label":"chmod","pattern":"chmod 600","mustError":false},
                          {"t":"filePresent","label":"présent","path":"notes.txt"},
                          {"t":"fileAbsent","label":"absent","path":"tmp.txt"},
                          {"t":"fileEquals","label":"contenu","path":"n.txt","value":"ok"},
                          {"t":"fileContains","label":"motif","path":"n.txt","value":"ok"},
                          {"t":"fileMode","label":"mode","path":"n.txt","value":"600"},
                          {"t":"userExists","label":"user","name":"agent"},
                          {"t":"userInGroup","label":"groupe","name":"agent","group":"sudo"},
                          {"t":"packageInstalled","label":"paquet","name":"curl"},
                          {"t":"packageAbsent","label":"sans","name":"telnet"},
                          {"t":"cronEmpty","label":"cron vide"},
                          {"t":"cronContains","label":"cron","pattern":"0 3 \\* \\* \\*"}]}"#,
        );
        match &shell {
            QuestStep::Shell { checks, .. } => {
                assert_eq!(checks.len(), 13);
                assert!(matches!(
                    checks[1],
                    ShellCheck::Ran {
                        must_error: Some(false),
                        ..
                    }
                ));
                assert!(matches!(checks[12], ShellCheck::CronContains { .. }));
            }
            other => panic!("attendu shell, trouvé {}", other.kind()),
        }
        round_trip(&shell);

        let cli: QuestStep = step(
            r#"{"kind":"cli","id":"n1","title":"VLAN","task":"Crée le VLAN 20","explain":"802.1Q",
                "devices":["SW1"],
                "solution":[{"device":"SW1","lines":["vlan 20","name SOINS"]}],
                "checks":[{"t":"ping","label":"ping","from":"PC1","to":"10.0.0.2","expect":true},
                          {"t":"tcp","label":"tcp","from":"PC1","to":"10.0.0.2","port":22,"expect":"open"},
                          {"t":"iface","label":"iface","device":"R1","name":"g0/1","ip":"10.0.0.1/30","up":true,"desc":"vers R2"},
                          {"t":"hostip","label":"hôte","device":"PC1","in":"10.0.0.0/24","gw":"10.0.0.254"},
                          {"t":"vlan","label":"vlan","device":"SW1","id":20,"name":"SOINS","ports":["f0/1"],"absent":false},
                          {"t":"port","label":"port","device":"SW1","name":"f0/4","mode":"access","vlan":20,"allowed":[20,30],"native":1,"up":true},
                          {"t":"route","label":"route","device":"R1","prefix":"0.0.0.0/0","code":"S","via":"10.0.0.2","absent":false},
                          {"t":"ospf","label":"ospf","device":"R1","neighbors":2},
                          {"t":"cfg","label":"cfg","device":"R1","pattern":"router ospf 1","absent":false},
                          {"t":"ran","label":"cmd","device":"SW1","pattern":"vlan 20"},
                          {"t":"nat","label":"nat","device":"R1","min":1}]}"#,
        );
        match &cli {
            QuestStep::Cli {
                devices,
                checks,
                solution,
                ..
            } => {
                assert_eq!(devices.len(), 1);
                assert_eq!(devices[0], "SW1");
                assert_eq!(solution[0].device, "SW1");
                assert_eq!(checks.len(), 11);
                assert!(matches!(
                    checks[4],
                    NetCheck::Vlan {
                        name: Some(_),
                        ports: Some(_),
                        absent: Some(false),
                        ..
                    }
                ));
                assert!(matches!(
                    checks[5],
                    NetCheck::Port {
                        mode: Some(PortMode::Access),
                        allowed: Some(_),
                        ..
                    }
                ));
                assert!(matches!(
                    checks[1],
                    NetCheck::Tcp {
                        expect: TcpExpect::Open,
                        ..
                    }
                ));
            }
            other => panic!("attendu cli, trouvé {}", other.kind()),
        }
        round_trip(&cli);

        let fields: QuestStep = step(
            r#"{"kind":"fields","id":"f1","title":"Trame","task":"Lis la trame","explain":"0x0800 = IPv4",
                "solution":"0800",
                "artifact":[{"kind":"hex","title":"En-tête","hex":"0800 4500","caption":"14 octets"},
                            {"kind":"text","title":"Journal","text":"eth0: link up"},
                            {"kind":"table","title":"Calculs","columns":["a","b"],"rows":[["1","2"]]}],
                "fields":[{"id":"proto","label":"Protocole","answer":"0800","accept":["0x0800","800"],"unit":"hex"},
                          {"id":"len","label":"Longueur","answer":1500,"tol":5,"placeholder":"octets"}]}"#,
        );
        match &fields {
            QuestStep::Fields {
                artifact, fields, ..
            } => {
                let artifact = artifact.as_ref().expect("documents");
                assert_eq!(artifact.len(), 3);
                assert!(matches!(artifact[2], QuestArtifact::Table { .. }));
                assert_eq!(fields.len(), 2);
                assert_eq!(fields[0].accepted().len(), 3);
                assert_eq!(fields[1].answer, QuestCell::Number(1500.0));
                assert_eq!(fields[1].tol, Some(5.0));
                assert_eq!(fields[0].unit.as_deref(), Some("hex"));
            }
            other => panic!("attendu fields, trouvé {}", other.kind()),
        }
        round_trip(&fields);

        let config: QuestStep = step(
            r#"{"kind":"config","id":"g1","title":"Unit","task":"Écris l'unité","explain":"systemd",
                "filename":"app.service","template":"[Unit]\nDescription=",
                "review":[{"label":"service","pattern":"\\[Service\\]"}],
                "solution":"[Unit]\nDescription=demo\n[Service]\nExecStart=/usr/bin/demo"}"#,
        );
        match &config {
            QuestStep::Config {
                filename,
                review,
                template,
                ..
            } => {
                assert_eq!(filename, "app.service");
                assert_eq!(review[0].pattern, "\\[Service\\]");
                assert!(template.is_some());
            }
            other => panic!("attendu config, trouvé {}", other.kind()),
        }
        round_trip(&config);

        // Le nom d'étape couvre les sept types du site.
        let kinds: Vec<&str> = [&sql, &plsql, &choice, &shell, &cli, &fields, &config]
            .iter()
            .map(|step| step.kind())
            .collect();
        assert_eq!(
            kinds,
            ["sql", "plsql", "choice", "shell", "cli", "fields", "config"]
        );
    }

    #[test]
    fn unknown_discriminants_fall_back_without_failing() {
        let video: FormationStep = step(r#"{"type":"video","url":"https://exemple.test/v.mp4"}"#);
        assert_eq!(video, FormationStep::Unknown);
        assert_eq!(video.type_name(), "unknown");
        assert!(!video.is_interactive());

        let docker: QuestStep = step(r#"{"kind":"docker","id":"x","title":"Conteneur"}"#);
        assert_eq!(docker, QuestStep::Unknown);
        assert_eq!(docker.kind(), "unknown");
        assert_eq!(docker.id(), "");
        assert!(docker.hints().is_empty());

        let artifact: QuestArtifact = step(r#"{"kind":"pdf","title":"Annexe"}"#);
        assert_eq!(artifact, QuestArtifact::Unknown);
    }

    #[test]
    fn quest_cells_keep_text_numbers_and_null() {
        let row: Vec<QuestCell> = step(r#"["total", 12, 12.5, null, "0"]"#);
        assert_eq!(row[0], QuestCell::Text("total".into()));
        assert_eq!(row[1], QuestCell::Number(12.0));
        assert_eq!(row[2], QuestCell::Number(12.5));
        assert_eq!(row[3], QuestCell::Null);
        assert_eq!(row[4], QuestCell::Text("0".into()));

        assert_eq!(row[1].as_text(), "12");
        assert_eq!(row[2].as_text(), "12.5");
        assert_eq!(row[3].as_text(), "");
        assert_eq!(row[1].to_string(), "12");
        assert_eq!(row[3].to_string(), "∅");

        let back = serde_json::to_string(&row).unwrap();
        assert_eq!(back, r#"["total",12,12.5,null,"0"]"#);
    }

    #[test]
    fn terminal_check_detects_an_empty_condition() {
        let empty: TerminalCheck = step("{}");
        assert!(empty.is_empty());
        let filled: TerminalCheck = step(r#"{"fileMode":{"path":"notes.txt","value":"600"}}"#);
        assert!(!filled.is_empty());
        assert_eq!(
            filled.file_mode.as_ref().map(|item| item.value.as_str()),
            Some("600")
        );
    }
}
