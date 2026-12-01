//! Communication avec le backend Express (`/api`) depuis l'application mobile.
//!
//! Reprend la logique de `frontend/src/data/repo.ts` : jeton Bearer stocké dans
//! la webview, rafraîchissement automatique, instantané de progression hors
//! ligne et file d'actions rejouées à la reconnexion. Aucun client Supabase
//! côté mobile : le backend reste l'unique source de vérité.

use std::sync::atomic::{AtomicU64, Ordering};

use akademia_core::types::{Summary, UserState};
use dioxus::prelude::*;
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

pub const API_BASE_URL: &str = match option_env!("AKADEMIA_API_URL") {
    Some(v) => v,
    None => "https://akademia-pgmm.onrender.com/api",
};

const TOKEN_KEY: &str = "akademia:token";
const REFRESH_KEY: &str = "akademia:refresh_token";
const USER_KEY: &str = "akademia:user";
const GUEST_KEY: &str = "guest";

// ---------- Stockage local (localStorage de la webview) ----------

pub async fn storage_get(key: &str) -> Option<String> {
    let script = format!(
        "return (() => {{ try {{ return localStorage.getItem({key:?}); }} catch (e) {{ return null; }} }})();"
    );
    match document::eval(&script).await {
        Ok(value) => value.as_str().map(str::to_string),
        Err(_) => None,
    }
}

pub async fn storage_set(key: &str, value: Option<&str>) {
    let script = match value {
        Some(value) => format!(
            "try {{ localStorage.setItem({key:?}, {value:?}); }} catch (e) {{}}"
        ),
        None => format!("try {{ localStorage.removeItem({key:?}); }} catch (e) {{}}"),
    };
    let _ = document::eval(&script).await;
}

// ---------- Types de réponse ----------

/// Utilisateur connecté, tel que renvoyé par `/auth/*` et `/me`.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct AuthUser {
    pub id: String,
    pub email: Option<String>,
    pub username: String,
    pub programme: Option<String>,
    pub filiere: Option<String>,
    pub annee: Option<u8>,
    pub theme: Option<String>,
}

#[derive(Clone, Debug, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct AuthResponse {
    pub token: Option<String>,
    pub refresh_token: Option<String>,
    pub user: AuthUser,
    pub state: Option<Value>,
    pub needs_confirmation: bool,
}

impl Default for AuthResponse {
    fn default() -> Self {
        Self {
            token: None,
            refresh_token: None,
            user: AuthUser::default(),
            state: None,
            needs_confirmation: false,
        }
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct RefreshResponse {
    token: Option<String>,
    refresh_token: Option<String>,
    user: Option<AuthUser>,
}

impl Default for RefreshResponse {
    fn default() -> Self {
        Self {
            token: None,
            refresh_token: None,
            user: None,
        }
    }
}

#[derive(Deserialize, Default)]
struct ProgressResponse {
    state: Option<Value>,
}

#[derive(Deserialize)]
pub struct ActionResponse {
    #[serde(default)]
    pub state: Value,
    #[serde(default)]
    pub summary: Option<Summary>,
}

#[derive(Deserialize, Default)]
struct StateResponse {
    state: Option<Value>,
}

/// Action de progression en attente de synchronisation.
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct PendingAction {
    pub id: String,
    pub action: Value,
}

/// Instantané local : dernier état connu + actions pas encore confirmées.
#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Snapshot {
    pub state: UserState,
    pub pending: Vec<PendingAction>,
}

// ---------- Erreurs ----------

#[derive(Clone, Debug)]
pub struct ApiError {
    pub message: String,
    pub status: Option<u16>,
}

impl ApiError {
    fn network(message: impl Into<String>) -> Self {
        Self {
            message: message.into(),
            status: None,
        }
    }

    fn is_invalid_action(&self) -> bool {
        matches!(self.status, Some(400) | Some(422))
    }
}

// ---------- Transport ----------

async fn call<T: DeserializeOwned>(
    method: reqwest::Method,
    path: &str,
    token: Option<&str>,
    body: Option<&Value>,
) -> Result<T, ApiError> {
    let mut request = reqwest::Client::new().request(method, format!("{API_BASE_URL}{path}"));
    if let Some(token) = token {
        request = request.bearer_auth(token);
    }
    if let Some(body) = body {
        request = request.json(body);
    }

    let response = request
        .send()
        .await
        .map_err(|error| ApiError::network(error.to_string()))?;
    let status = response.status();
    let text = response
        .text()
        .await
        .map_err(|error| ApiError::network(error.to_string()))?;

    if !status.is_success() {
        let message = serde_json::from_str::<Value>(&text)
            .ok()
            .and_then(|value| value.get("error").and_then(Value::as_str).map(str::to_string))
            .unwrap_or_else(|| format!("Erreur réseau ({})", status.as_u16()));
        return Err(ApiError {
            message,
            status: Some(status.as_u16()),
        });
    }

    if text.trim().is_empty() {
        return Err(ApiError::network("Réponse vide du serveur"));
    }
    serde_json::from_str(&text)
        .map_err(|error| ApiError::network(format!("Réponse invalide : {error}")))
}

/// Rafraîchit la session et met à jour le stockage local.
async fn refresh_session() -> Result<String, ApiError> {
    let refresh_token = storage_get(REFRESH_KEY)
        .await
        .ok_or_else(|| ApiError {
            message: "Session expirée, reconnecte-toi.".to_string(),
            status: Some(401),
        })?;
    let body = json!({ "refreshToken": refresh_token });
    let response: RefreshResponse =
        call(reqwest::Method::POST, "/auth/refresh", None, Some(&body)).await?;

    let token = response.token.ok_or_else(|| ApiError {
        message: "Session expirée, reconnecte-toi.".to_string(),
        status: Some(401),
    })?;
    storage_set(TOKEN_KEY, Some(&token)).await;
    if let Some(refresh) = response.refresh_token.as_deref() {
        storage_set(REFRESH_KEY, Some(refresh)).await;
    }
    if let Some(user) = response.user.as_ref() {
        save_user(user).await;
    }
    Ok(token)
}

/// Appel authentifié, avec un rafraîchissement du jeton sur un 401.
async fn authed_call<T: DeserializeOwned>(
    method: reqwest::Method,
    path: &str,
    body: Option<&Value>,
) -> Result<T, ApiError> {
    let token = storage_get(TOKEN_KEY).await.ok_or_else(|| ApiError {
        message: "Connecte-toi pour accéder à ta progression.".to_string(),
        status: Some(401),
    })?;

    match call::<T>(method.clone(), path, Some(&token), body).await {
        Err(error) if error.status == Some(401) => {
            let fresh = refresh_session().await?;
            call(method, path, Some(&fresh), body).await
        }
        result => result,
    }
}

async fn save_user(user: &AuthUser) {
    let json = serde_json::to_string(user).unwrap_or_default();
    storage_set(USER_KEY, Some(&json)).await;
}

async fn clear_session() {
    storage_set(TOKEN_KEY, None).await;
    storage_set(REFRESH_KEY, None).await;
    storage_set(USER_KEY, None).await;
}

// ---------- Authentification ----------

async fn save_session(response: &AuthResponse) {
    if let Some(token) = response.token.as_deref() {
        storage_set(TOKEN_KEY, Some(token)).await;
    }
    if let Some(refresh) = response.refresh_token.as_deref() {
        storage_set(REFRESH_KEY, Some(refresh)).await;
    }
    save_user(&response.user).await;
}

pub async fn signin(email: &str, password: &str) -> Result<AuthResponse, String> {
    let body = json!({ "email": email.trim().to_lowercase(), "password": password });
    let response: AuthResponse =
        call(reqwest::Method::POST, "/auth/signin", None, Some(&body))
            .await
            .map_err(|error| error.message)?;
    save_session(&response).await;
    Ok(response)
}

pub async fn signup(
    email: &str,
    password: &str,
    username: &str,
    programme: &str,
    annee: u8,
    filiere: Option<&str>,
) -> Result<AuthResponse, String> {
    let body = json!({
        "email": email.trim().to_lowercase(),
        "password": password,
        "username": username.trim(),
        "programme": programme,
        "annee": annee,
        "filiere": filiere,
    });
    let response: AuthResponse =
        call(reqwest::Method::POST, "/auth/signup", None, Some(&body))
            .await
            .map_err(|error| error.message)?;
    if response.token.is_some() {
        save_session(&response).await;
    }
    Ok(response)
}

pub async fn signout() {
    if let Some(token) = storage_get(TOKEN_KEY).await {
        let _ = call::<Value>(reqwest::Method::POST, "/auth/signout", Some(&token), None).await;
    }
    clear_session().await;
}

pub async fn is_signed_in() -> bool {
    storage_get(TOKEN_KEY).await.is_some()
}

pub async fn stored_user() -> Option<AuthUser> {
    let raw = storage_get(USER_KEY).await?;
    serde_json::from_str(&raw).ok()
}

async fn fetch_me(token: &str) -> Result<AuthUser, ApiError> {
    call::<AuthUser>(reqwest::Method::GET, "/me", Some(token), None).await
}

/// Recharge le profil depuis le backend (avec rafraîchissement si besoin).
pub async fn refresh_user() -> Option<AuthUser> {
    let user = authed_call::<AuthUser>(reqwest::Method::GET, "/me", None)
        .await
        .ok()?;
    save_user(&user).await;
    Some(user)
}

/// Reprise de session au démarrage : vérifie le jeton (rafraîchi si expiré)
/// puis charge la progression. Renvoie `None` sans session utilisable.
pub async fn restore_session() -> Option<(AuthUser, UserState)> {
    let token = storage_get(TOKEN_KEY).await?;
    let cached = stored_user().await;

    let user = match fetch_me(&token).await {
        Ok(user) => user,
        Err(error) if error.status == Some(401) => match refresh_session().await {
            Ok(fresh) => fetch_me(&fresh).await.ok()?,
            Err(_) => {
                clear_session().await;
                return None;
            }
        },
        // Serveur injoignable : on garde le profil déjà connu.
        Err(_) => cached?,
    };
    save_user(&user).await;

    let state = match refresh_progress().await {
        Some(state) => state,
        None => read_snapshot(&user.id)
            .await
            .map(|snapshot| snapshot.state)
            .unwrap_or_default(),
    };
    Some((user, state))
}

// ---------- Progression ----------

fn snapshot_key(user_id: &str) -> String {
    format!("akademia:snapshot:{user_id}")
}

async fn current_key() -> String {
    stored_user()
        .await
        .map(|user| user.id)
        .unwrap_or_else(|| GUEST_KEY.to_string())
}

pub async fn read_snapshot(key: &str) -> Option<Snapshot> {
    let raw = storage_get(&snapshot_key(key)).await?;
    serde_json::from_str(&raw).ok()
}

pub async fn write_snapshot(key: &str, snapshot: &Snapshot) {
    let json = serde_json::to_string(snapshot).unwrap_or_default();
    storage_set(&snapshot_key(key), Some(&json)).await;
}

/// Score de richesse d'un état, comme `stateScore` sur le web : il permet de
/// garder la progression la plus avancée entre local et serveur.
fn state_score(state: &UserState) -> i64 {
    let chapters: i64 = state.chapters_read.values().map(|list| list.len() as i64).sum();
    state.xp * 1000
        + chapters * 100
        + state.attempts.len() as i64 * 10
        + state.exam_best.len() as i64 * 50
        + state.review.len() as i64
}

fn richer(a: Option<UserState>, b: Option<UserState>) -> Option<UserState> {
    match (a, b) {
        (None, None) => None,
        (Some(state), None) | (None, Some(state)) => Some(state),
        (Some(a), Some(b)) => Some(if state_score(&a) >= state_score(&b) { a } else { b }),
    }
}

fn normalize(value: &Value) -> UserState {
    akademia_core::progress::normalize_state_value(value)
}

/// Progression enregistrée localement pour la session courante.
pub async fn load_cached_state() -> Option<UserState> {
    read_snapshot(&current_key().await)
        .await
        .map(|snapshot| snapshot.state)
}

pub async fn fetch_progress() -> Result<UserState, ApiError> {
    let response: ProgressResponse =
        authed_call(reqwest::Method::GET, "/progress", None).await?;
    Ok(response
        .state
        .as_ref()
        .map(normalize)
        .unwrap_or_default())
}

pub async fn sync_progress(state: &UserState) -> Result<UserState, ApiError> {
    let body = json!({ "state": state });
    let response: StateResponse =
        authed_call(reqwest::Method::POST, "/progress/sync", Some(&body)).await?;
    Ok(response
        .state
        .as_ref()
        .map(normalize)
        .unwrap_or_else(|| state.clone()))
}

/// Rejoue les actions en attente ; renvoie le dernier état et résumé confirmés.
pub async fn flush_pending() -> Option<(UserState, Option<Summary>)> {
    let key = current_key().await;
    let mut snapshot = read_snapshot(&key).await?;
    if snapshot.pending.is_empty() || !is_signed_in().await {
        return None;
    }

    let mut last: Option<(UserState, Option<Summary>)> = None;
    while let Some(first) = snapshot.pending.first().cloned() {
        let body = json!({ "actionId": first.id, "action": first.action });
        match authed_call::<ActionResponse>(
            reqwest::Method::POST,
            "/progress/actions",
            Some(&body),
        )
        .await
        {
            Ok(response) => {
                snapshot.pending.remove(0);
                snapshot.state = normalize(&response.state);
                write_snapshot(&key, &snapshot).await;
                last = Some((snapshot.state.clone(), response.summary));
            }
            Err(error) if error.is_invalid_action() => {
                // Action refusée (contenu supprimé, format inconnu) : la rejouer
                // ne servirait à rien, on la retire pour ne pas bloquer la file.
                snapshot.pending.remove(0);
                write_snapshot(&key, &snapshot).await;
            }
            Err(_) => break,
        }
    }
    last
}

/// Résultat d'une action : état à jour et résumé calculé par le serveur
/// quand l'envoi a réussi (badges et objectif du jour font foi côté backend).
pub struct CommitResult {
    pub state: UserState,
    pub summary: Option<Summary>,
}

/// Ajoute une action à la file, met à jour l'état local puis synchronise.
pub async fn commit_action(action: Value, optimistic: &UserState) -> CommitResult {
    let key = current_key().await;
    let mut snapshot = read_snapshot(&key).await.unwrap_or_default();
    snapshot.state = optimistic.clone();
    snapshot.pending.push(PendingAction {
        id: new_action_id().await,
        action,
    });
    write_snapshot(&key, &snapshot).await;

    if is_signed_in().await {
        if let Some((state, summary)) = flush_pending().await {
            return CommitResult {
                state,
                summary,
            };
        }
    }
    CommitResult {
        state: optimistic.clone(),
        summary: None,
    }
}

/// Récupère l'état le plus avancé : file rejouée, serveur, puis local.
pub async fn refresh_progress() -> Option<UserState> {
    let key = current_key().await;
    if key != GUEST_KEY {
        adopt_guest_progress(&key).await;
    }
    let _ = flush_pending().await;

    let local = read_snapshot(&key).await.map(|snapshot| snapshot.state);
    let remote = if is_signed_in().await {
        fetch_progress().await.ok()
    } else {
        None
    };

    let best = richer(remote.clone(), local)?;
    if let Some(remote) = remote.as_ref() {
        if state_score(&best) > state_score(remote) {
            let _ = sync_progress(&best).await;
        }
    }

    let mut snapshot = read_snapshot(&key).await.unwrap_or_default();
    snapshot.state = best.clone();
    write_snapshot(&key, &snapshot).await;
    Some(best)
}

/// Reprend la progression invitée quand le compte est encore vierge, comme le
/// sauvetage de `rescueLocalSnapshot` sur le web.
async fn adopt_guest_progress(key: &str) {
    let Some(guest) = read_snapshot(GUEST_KEY).await else {
        return;
    };
    let guest_score = state_score(&guest.state);
    if guest_score == 0 {
        return;
    }
    let mut own = read_snapshot(key).await.unwrap_or_default();
    let remote_fresh = match fetch_progress().await {
        Ok(remote) => akademia_core::progress::is_fresh(&remote),
        Err(_) => false,
    };
    if !remote_fresh || guest_score <= state_score(&own.state) {
        return;
    }
    for action in guest.pending {
        if !own.pending.iter().any(|pending| pending.id == action.id) {
            own.pending.push(action);
        }
    }
    own.state = guest.state;
    write_snapshot(key, &own).await;
}

// ---------- Identifiants d'action ----------

static ACTION_COUNTER: AtomicU64 = AtomicU64::new(1);

/// UUID v4 : `crypto.randomUUID` dans la webview, repli déterministe sinon.
async fn new_action_id() -> String {
    let script = "return (typeof crypto !== 'undefined' && crypto.randomUUID) \
                  ? crypto.randomUUID() \
                  : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { \
                      const r = (Math.random() * 16) | 0; \
                      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16); \
                    });";
    if let Ok(value) = document::eval(script).await {
        if let Some(uuid) = value.as_str() {
            return uuid.to_string();
        }
    }
    let counter = ACTION_COUNTER.fetch_add(1, Ordering::Relaxed);
    format!("00000000-0000-4000-8000-{counter:012x}")
}
