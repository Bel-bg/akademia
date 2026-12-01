//! Dates « jour » (`YYYY-MM-DD`) et identifiants, sans dépendance externe.
//!
//! Le web lit l'heure du navigateur ; ici le jour courant est injecté dans les
//! fonctions de progression (`today`), ce qui rend les règles testables et
//! déterministes. [`today`] fournit la valeur par défaut en UTC — le passage à
//! la date locale de l'appareil se fera dans la couche plateforme.

#[cfg(not(target_arch = "wasm32"))]
use std::time::{SystemTime, UNIX_EPOCH};

/// Clé de jour : `YYYY-MM-DD`.
pub type DateKey = String;

/// Convertit une date civile en nombre de jours depuis l'époque Unix.
fn days_from_civil(year: i64, month: i64, day: i64) -> i64 {
    let year = if month <= 2 { year - 1 } else { year };
    let era = if year >= 0 { year } else { year - 399 } / 400;
    let year_of_era = year - era * 400;
    let month_prime = (month + 9) % 12;
    let day_of_year = (153 * month_prime + 2) / 5 + day - 1;
    let day_of_era = year_of_era * 365 + year_of_era / 4 - year_of_era / 100 + day_of_year;
    era * 146_097 + day_of_era - 719_468
}

/// Inverse de [`days_from_civil`].
fn civil_from_days(days: i64) -> (i64, i64, i64) {
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let day_of_era = z - era * 146_097;
    let year_of_era =
        (day_of_era - day_of_era / 1_460 + day_of_era / 36_524 - day_of_era / 146_096) / 365;
    let year = year_of_era + era * 400;
    let day_of_year = day_of_era - (365 * year_of_era + year_of_era / 4 - year_of_era / 100);
    let month_prime = (5 * day_of_year + 2) / 153;
    let day = day_of_year - (153 * month_prime + 2) / 5 + 1;
    let month = if month_prime < 10 {
        month_prime + 3
    } else {
        month_prime - 9
    };
    (if month <= 2 { year + 1 } else { year }, month, day)
}

fn format(year: i64, month: i64, day: i64) -> String {
    format!("{year:04}-{month:02}-{day:02}")
}

/// Construit une clé de jour.
pub fn date_key(year: i64, month: i64, day: i64) -> DateKey {
    format(year, month, day)
}

/// Secondes depuis l'époque Unix.
///
/// `SystemTime` panique en WebAssembly : sur le web on interroge l'horloge du
/// navigateur, qui donne aussi l'heure locale de l'appareil comme le site.
#[cfg(target_arch = "wasm32")]
fn now_seconds() -> i64 {
    (js_sys::Date::now() / 1000.0) as i64
}

#[cfg(not(target_arch = "wasm32"))]
fn now_seconds() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_secs() as i64)
        .unwrap_or(0)
}

/// Millisecondes depuis l'époque Unix, pour les identifiants.
#[cfg(target_arch = "wasm32")]
fn now_millis() -> u64 {
    js_sys::Date::now() as u64
}

#[cfg(not(target_arch = "wasm32"))]
fn now_millis() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_millis() as u64)
        .unwrap_or(0)
}

/// Jour courant, au format `YYYY-MM-DD`.
///
/// Sur le web, c'est la date **locale** du navigateur (comme `todayKey()` du
/// site) ; sur les plateformes natives, la date UTC faute de fuseau horaire
/// dans la bibliothèque standard.
pub fn today() -> DateKey {
    #[cfg(target_arch = "wasm32")]
    {
        let date = js_sys::Date::new_0();
        return format(
            date.get_full_year() as i64,
            date.get_month() as i64 + 1,
            date.get_date() as i64,
        );
    }
    #[cfg(not(target_arch = "wasm32"))]
    {
        from_epoch_days(now_seconds().div_euclid(86_400))
    }
}

/// Clé de jour à partir d'un nombre de jours depuis l'époque Unix.
pub fn from_epoch_days(days: i64) -> DateKey {
    let (year, month, day) = civil_from_days(days);
    format(year, month, day)
}

/// Nombre de jours depuis l'époque Unix, si la clé est valide.
pub fn to_epoch_days(key: &str) -> Option<i64> {
    let mut parts = key.split('-');
    let year: i64 = parts.next()?.trim().parse().ok()?;
    let month: i64 = parts.next()?.trim().parse().ok()?;
    let day: i64 = parts.next()?.trim().parse().ok()?;
    if parts.next().is_some() || !(1..=12).contains(&month) || !(1..=31).contains(&day) {
        return None;
    }
    Some(days_from_civil(year, month, day))
}

/// Ajoute `n` jours (négatif accepté).
pub fn add_days(key: &str, n: i64) -> DateKey {
    match to_epoch_days(key) {
        Some(days) => from_epoch_days(days + n),
        None => key.to_string(),
    }
}

/// `b - a` en jours (0 si une clé est invalide).
pub fn diff_days(a: &str, b: &str) -> i64 {
    match (to_epoch_days(a), to_epoch_days(b)) {
        (Some(a), Some(b)) => b - a,
        _ => 0,
    }
}

/// Horodatage ISO 8601 en UTC (`2026-11-29T14:03:07Z`), pour les tentatives et
/// les badges — même format que les dates `toISOString()` du web.
pub fn now_iso8601() -> String {
    let seconds = now_seconds();
    let days = seconds.div_euclid(86_400);
    let rem = seconds.rem_euclid(86_400);
    let (year, month, day) = civil_from_days(days);
    format!(
        "{year:04}-{month:02}-{day:02}T{:02}:{:02}:{:02}Z",
        rem / 3600,
        (rem % 3600) / 60,
        rem % 60
    )
}

/// Identifiant court et unique (tentatives, etc.).
pub fn uid() -> String {
    use std::sync::atomic::{AtomicU64, Ordering};
    static COUNTER: AtomicU64 = AtomicU64::new(0);

    let millis = now_millis();
    let seq = COUNTER.fetch_add(1, Ordering::Relaxed);
    format!("{millis:x}{seq:x}")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn round_trips_civil_dates() {
        for key in ["1970-01-01", "2024-02-29", "2026-11-29", "1999-12-31"] {
            let days = to_epoch_days(key).unwrap();
            assert_eq!(from_epoch_days(days), key);
        }
        assert_eq!(to_epoch_days("1970-01-01"), Some(0));
    }

    #[test]
    fn adds_days_across_month_and_year_boundaries() {
        assert_eq!(add_days("2026-11-29", 1), "2026-11-30");
        assert_eq!(add_days("2026-11-30", 1), "2026-12-01");
        assert_eq!(add_days("2026-12-31", 1), "2027-01-01");
        assert_eq!(add_days("2024-02-28", 1), "2024-02-29");
        assert_eq!(add_days("2025-02-28", 1), "2025-03-01");
        assert_eq!(add_days("2026-01-01", -1), "2025-12-31");
    }

    #[test]
    fn measures_day_gaps() {
        assert_eq!(diff_days("2026-11-28", "2026-11-29"), 1);
        assert_eq!(diff_days("2026-11-29", "2026-11-29"), 0);
        assert_eq!(diff_days("2026-11-29", "2026-12-01"), 2);
        assert_eq!(diff_days("pas-une-date", "2026-12-01"), 0);
    }

    #[test]
    fn today_is_a_valid_key() {
        let key = today();
        assert_eq!(key.len(), 10);
        assert!(to_epoch_days(&key).is_some());
    }

    #[test]
    fn uids_differ() {
        assert_ne!(uid(), uid());
    }

    #[test]
    fn timestamps_are_iso_8601() {
        let stamp = now_iso8601();
        assert_eq!(stamp.len(), 20);
        assert!(stamp.ends_with('Z'));
        assert_eq!(&stamp[10..11], "T");
        assert_eq!(to_epoch_days(&stamp[..10]).is_some(), true);
    }
}
