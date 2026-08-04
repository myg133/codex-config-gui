use serde::Serialize;
use crate::config::{ConfigToml, validate_config as validate_cfg};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;

/// Get the default config path (~/.codex/config.toml)
fn get_config_path() -> PathBuf {
    let home = dirs::home_dir().unwrap_or_else(|| PathBuf::from("."));
    home.join(".codex").join("config.toml")
}

pub struct ConfigState {
    inner: Mutex<ConfigStateInner>,
}

struct ConfigStateInner {
    config: Option<ConfigToml>,
    config_path: PathBuf,
}

impl Default for ConfigState {
    fn default() -> Self {
        Self {
            inner: Mutex::new(ConfigStateInner {
                config: None,
                config_path: get_config_path(),
            }),
        }
    }
}

/// Load config from file
#[tauri::command]
pub async fn load_config(
    state: tauri::State<'_, ConfigState>,
    path: Option<String>,
) -> Result<ConfigToml, String> {
    let config_path = path.map(PathBuf::from).unwrap_or_else(|| get_config_path());

    let content = fs::read_to_string(&config_path).map_err(|e| {
        format!("Failed to read config file '{}': {}", config_path.display(), e)
    })?;

    let config: ConfigToml =
        toml::from_str(&content).map_err(|e| format!("Failed to parse config: {}", e))?;

    {
        let mut inner = state.inner.lock().map_err(|e| format!("State lock: {}", e))?;
        inner.config = Some(config.clone());
        inner.config_path = config_path.clone();
    }

    Ok(config)
}

/// Save config to file
#[tauri::command]
pub async fn save_config(
    state: tauri::State<'_, ConfigState>,
    config_json: String,
    path: Option<String>,
) -> Result<(), String> {
    let config: ConfigToml =
        serde_json::from_str(&config_json).map_err(|e| format!("Failed to parse config: {}", e))?;

    let config_path: PathBuf = path
        .map(PathBuf::from)
        .unwrap_or_else(|| {
            let st = state.inner.lock().map_err(|e| format!("State lock: {}", e)).unwrap();
            st.config_path.clone()
        });

    let toml_str = toml::to_string_pretty(&config)
        .map_err(|e| format!("Failed to serialize config: {}", e))?;

    // Ensure parent directory exists
    if let Some(parent) = config_path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create directory '{}': {}", parent.display(), e))?;
    }

    fs::write(&config_path, toml_str)
        .map_err(|e| format!("Failed to write config file '{}': {}", config_path.display(), e))?;

    {
        let mut inner = state.inner.lock().map_err(|e| format!("State lock: {}", e)).unwrap();
        inner.config = Some(config);
        inner.config_path = config_path;
    }

    Ok(())
}

/// Validate current config
#[tauri::command]
pub async fn validate_config(config_json: String) -> Result<serde_json::Value, String> {
    let config: ConfigToml =
        serde_json::from_str(&config_json).map_err(|e| format!("Failed to parse config: {}", e))?;

    let issues = validate_cfg(&config);

    Ok(serde_json::json!({
        "valid": issues.is_empty(),
        "issues": issues,
    }))
}

/// Get TOML preview of current config
#[tauri::command]
pub async fn get_config_preview(config_json: String) -> Result<String, String> {
    let config: ConfigToml =
        serde_json::from_str(&config_json).map_err(|e| format!("Failed to parse config: {}", e))?;

    toml::to_string_pretty(&config)
        .map_err(|e| format!("Failed to serialize config: {}", e))
}

/// Open the config directory in file explorer
#[tauri::command]
pub async fn open_config_dir(path: Option<String>) -> Result<(), String> {
    let config_path = path.map(PathBuf::from).unwrap_or_else(|| get_config_path());
    let dir = config_path
        .parent()
        .ok_or_else(|| "Config path has no parent directory".to_string())?
        .to_owned();

    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer")
            .arg(&dir)
            .spawn()
            .map_err(|e| format!("Failed to open explorer: {}", e))?;
    }

    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(&dir)
            .spawn()
            .map_err(|e| format!("Failed to open finder: {}", e))?;
    }

    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("xdg-open")
            .arg(&dir)
            .spawn()
            .map_err(|e| format!("Failed to open file manager: {}", e))?;
    }

    Ok(())
}


// ─── Profile management ──────────────────────────────────────

/// Information about a profile file on disk.
#[derive(Debug, Clone, Serialize)]
pub struct ProfileInfo {
    /// Display name (the file's stem, e.g. "production" for production.toml)
    pub name: String,
    /// Absolute path to the profile file
    pub path: String,
    /// File size in bytes
    pub size: u64,
    /// Last modified time, ISO 8601 (e.g. "2026-08-04T15:30:00Z") or empty
    pub modified: String,
}

/// Get the default profiles directory (~/.codex/, the codex home).
/// Profiles are .toml files in this directory, EXCLUDING config.toml (the main config).
fn get_profiles_dir() -> PathBuf {
    let home = dirs::home_dir().unwrap_or_else(|| PathBuf::from("."));
    home.join(".codex")
}

/// List all profile files in the given directory (defaults to
/// ~/.codex/). Skips config.toml. Returns at least an empty list, never an error
/// for a missing directory.
#[tauri::command]
pub async fn list_profiles(dir: Option<String>) -> Result<Vec<ProfileInfo>, String> {
    let dir_path = dir.map(PathBuf::from).unwrap_or_else(get_profiles_dir);
    if !dir_path.exists() {
        return Ok(Vec::new());
    }

    let entries = fs::read_dir(&dir_path)
        .map_err(|e| format!("Failed to read profiles dir '{}': {}", dir_path.display(), e))?;

    let mut profiles = Vec::new();
    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        // Only consider profile files: <name>.config.toml (NOT config.toml itself)
        let file_name = match path.file_name().and_then(|n| n.to_str()) {
            Some(n) => n,
            None => continue,
        };
        // Accept either: <name>.config.toml (named profile) or the bare
        // "config.toml" (the default profile, mapped to name="default" below).
        if file_name != "config.toml" && !file_name.ends_with(".config.toml") {
            continue;
        }
        // Strip the ".config.toml" suffix to get the profile name
        // Derive the display name:
        //   config.toml          -> "default"
        //   <name>.config.toml  -> "<name>"
        //   anything else       -> file stem (without .toml)
        let name: String = if file_name == "config.toml" {
            "default".to_string()
        } else if let Some(stem) = file_name.strip_suffix(".config.toml") {
            stem.to_string()
        } else if let Some(stem) = file_name.strip_suffix(".toml") {
            stem.to_string()
        } else {
            file_name.to_string()
        };

        let meta = match entry.metadata() {
            Ok(m) => m,
            Err(_) => continue,
        };
        let modified = meta
            .modified()
            .ok()
            .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
            .map(|d| chrono_format(d.as_secs() as i64))
            .unwrap_or_default();
        profiles.push(ProfileInfo {
            name,
            path: path.to_string_lossy().to_string(),
            size: meta.len(),
            modified,
        });
    }
    // Sort by name for stable display
    profiles.sort_by(|a, b| a.name.cmp(&b.name));
    Ok(profiles)
}



/// Tiny ISO 8601 formatter so we don't pull in the `chrono` crate.
fn chrono_format(secs: i64) -> String {
    // Days since 1970-01-01
    let days = secs.div_euclid(86_400);
    let secs_of_day = secs.rem_euclid(86_400);
    let hour = secs_of_day / 3600;
    let minute = (secs_of_day % 3600) / 60;
    let second = secs_of_day % 60;

    // Compute year/month/day from days-since-epoch (Howard Hinnant's algorithm)
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64; // [0, 146096]
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146_096) / 365;
    let y = yoe as i64 + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = if m <= 2 { y + 1 } else { y };

    format!(
        "{:04}-{:02}-{:02}T{:02}:{:02}:{:02}Z",
        year, m, d, hour, minute, second
    )
}

/// Create a new blank profile at <dir>/<name>.toml and return its path.
#[tauri::command]
pub async fn create_profile(
    name: String,
    dir: Option<String>,
) -> Result<String, String> {
    let dir_path = dir.map(PathBuf::from).unwrap_or_else(get_profiles_dir);
    fs::create_dir_all(&dir_path)
        .map_err(|e| format!("Failed to create profiles dir '{}': {}", dir_path.display(), e))?;

    // Sanitize name: keep alnum, dash, underscore, dot
    let safe: String = name
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '_' || c == '.' {
                c
            } else {
                '_'
            }
        })
        .collect();
    if safe.is_empty() {
        return Err("Profile name must contain at least one valid character".to_string());
    }
    let file_path = dir_path.join(format!("{}.config.toml", safe));

    // Don't overwrite existing profiles
    if file_path.exists() {
        return Err(format!(
            "Profile '{}' already exists at {}",
            safe,
            file_path.display()
        ));
    }

    let blank = r#"# Codex profile
# Edit this file to configure this profile. Save and the changes will be
# applied whenever this profile is loaded or run.

[config]
mode = "auto"
model = ""
auto_approve = []
"#;
    fs::write(&file_path, blank)
        .map_err(|e| format!("Failed to write profile '{}': {}", file_path.display(), e))?;
    Ok(file_path.to_string_lossy().to_string())
}

/// Delete a profile file.
#[tauri::command]
pub async fn delete_profile(path: String) -> Result<(), String> {
    let p = PathBuf::from(&path);
    if !p.exists() {
        return Err(format!("Profile file does not exist: {}", path));
    }
    // Refuse to delete files outside the profiles dir to be safe
    let profiles_dir = get_profiles_dir();
    let canonical_profiles = profiles_dir.canonicalize().unwrap_or(profiles_dir);
    let canonical_target = p.canonicalize().map_err(|e| format!("Invalid path: {}", e))?;
    if !canonical_target.starts_with(&canonical_profiles) {
        return Err("Refusing to delete a file outside the profiles directory".to_string());
    }
    fs::remove_file(&p).map_err(|e| format!("Failed to delete '{}': {}", path, e))?;
    Ok(())
}

/// Open a NEW terminal window and run `codex` with the given profile.
///
/// Equivalent to manually opening cmd/Terminal.app/etc. and typing
/// `codex -p <name>` (or just `codex` for the default profile).
/// Returns the command line that was launched so the UI can show it.
#[tauri::command]
pub async fn run_codex_with_profile(
    path: String,
    cwd: Option<String>,
) -> Result<String, String> {
    let profile_path = PathBuf::from(&path);
    if !profile_path.is_file() {
        return Err(format!("Profile file not found: {}", path));
    }

    let file_name = profile_path
        .file_name()
        .and_then(|n| n.to_str())
        .ok_or_else(|| "Invalid path: no file name".to_string())?
        .to_string();

    let mut args: Vec<String> = Vec::new();
    let mut display_name = String::from("default");
    if file_name != "config.toml" {
        let name: String = if let Some(stem) = file_name.strip_suffix(".config.toml") {
            stem.to_string()
        } else if let Some(stem) = file_name.strip_suffix(".toml") {
            stem.to_string()
        } else {
            file_name.clone()
        };
        display_name = name.clone();

        let home = dirs::home_dir().unwrap_or_else(|| PathBuf::from("."));
        let codex_home = home.join(".codex");
        let canonical_target = codex_home.join(format!("{}.config.toml", name));

        fs::create_dir_all(&codex_home)
            .map_err(|e| format!("Failed to create $CODEX_HOME '{}': {}", codex_home.display(), e))?;

        let needs_stage = profile_path
            .canonicalize()
            .ok()
            .zip(canonical_target.canonicalize().ok())
            .map(|(a, b)| a != b)
            .unwrap_or(true);

        if needs_stage {
            fs::copy(&profile_path, &canonical_target).map_err(|e| {
                format!("Failed to stage profile to '{}': {}", canonical_target.display(), e)
            })?;
        }

        args.push(String::from("-p"));
        args.push(name);
    }

    let arg_str = args.join(" ");

    #[cfg(target_os = "windows")]
    {
        // `cmd /c start "Title" codex [args...]`
        //   - first quoted arg becomes the window title (cmd treats it as
        //     title when no such executable exists)
        //   - everything after is the command line to run in the new window
        let title = format!("Codex - {}", display_name);
        let mut cmd = std::process::Command::new("cmd");
        cmd.arg("/c").arg("start").arg(&title).arg("codex");
        for a in &args { cmd.arg(a); }
        if let Some(dir) = cwd.as_deref().filter(|s| !s.is_empty()) {
            cmd.current_dir(dir);
        }
        cmd.spawn().map_err(|e| {
            format!(
                "Failed to open terminal: {}. Is 'codex' installed and on PATH? (cwd={:?})",
                e, cwd
            )
        })?;
    }

    #[cfg(target_os = "macos")]
    {
        // AppleScript: opens Terminal.app and runs the command in a new window.
        let codex_cmd = if args.is_empty() {
            String::from("codex")
        } else {
            format!("codex {}", arg_str)
        };
        // Escape backslashes + double quotes for embedding inside AppleScript.
        let escaped = codex_cmd.replace('\\', "\\\\").replace('"', "\"");
        let script = format!(
            r#"tell application "Terminal" to do script "{}""#,
            escaped
        );
        let mut cmd = std::process::Command::new("osascript");
        cmd.args(&["-e", &script]);
        if let Some(dir) = cwd.as_deref().filter(|s| !s.is_empty()) {
            cmd.current_dir(dir);
        }
        cmd.spawn()
            .map_err(|e| format!("Failed to open Terminal.app: {}", e))?;
    }

    #[cfg(target_os = "linux")]
    {
        // Try common terminal emulators in order; the first one that succeeds wins.
        // The trailing `read` keeps the window open after codex exits so the user can read output.
        let inner = format!(
            "codex {}; echo; echo '[codex exited] Press Enter to close'; read _",
            arg_str
        );
        let candidates: &[(&str, &[&str])] = &[
            ("gnome-terminal", &["--"]),
            ("konsole", &["-e"]),
            ("xterm", &["-e"]),
        ];
        let mut last_err: Option<String> = None;
        let mut spawned = false;
        for (bin, prefix) in candidates {
            let mut cmd = std::process::Command::new(bin);
            for p in prefix.iter() { cmd.arg(p); }
            cmd.args(&["bash", "-c", &inner]);
            if let Some(dir) = cwd.as_deref().filter(|s| !s.is_empty()) {
                cmd.current_dir(dir);
            }
            match cmd.spawn() {
                Ok(_) => { spawned = true; break; }
                Err(e) => { last_err = Some(format!("{}: {}", bin, e)); }
            }
        }
        if !spawned {
            return Err(format!(
                "No supported terminal emulator found (tried gnome-terminal, konsole, xterm). Last error: {}",
                last_err.unwrap_or_default()
            ));
        }
    }

    Ok(if arg_str.is_empty() {
        String::from("codex")
    } else {
        format!("codex {}", arg_str)
    })
}







// `--- Fetch models from a provider's API ---` ----------------

/// Result returned by fetch_provider_models.
#[derive(Debug, Clone, Serialize)]
pub struct FetchedModels {
    pub models: Vec<String>,
    pub source_url: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub warning: Option<String>,
}

const FETCH_TIMEOUT_SECS: u64 = 10;

/// Build the models-list URL for the provider: {base_url}/models.
fn models_url_for(base_url: &str) -> Result<String, String> {
    let trimmed = base_url.trim().trim_end_matches('/');
    if trimmed.is_empty() {
        return Err("Provider base_url is empty - set it before fetching models".to_string());
    }
    Ok(format!("{}/models", trimmed))
}

/// Resolve an auth header value from the provider config. Looks up
/// env_key in the current process environment; falls back to
/// experimental_bearer_token. Returns None if neither is usable.
fn resolve_auth(provider: &crate::config::ModelProviderInfo) -> Result<Option<String>, String> {
    if !provider.env_key.is_empty() {
        match std::env::var(&provider.env_key) {
            Ok(v) if !v.is_empty() => return Ok(Some(v)),
            Ok(_) => {}
            Err(_) => {
                return Err(format!(
                    "Env var '{}' for env_key is not set in this process. Set it in your shell before fetching.",
                    provider.env_key
                ));
            }
        }
    }
    if !provider.experimental_bearer_token.is_empty() {
        return Ok(Some(provider.experimental_bearer_token.clone()));
    }
    Ok(None)
}

/// Fetch the model list from the provider API. Tries the OpenAI-compatible
/// {base_url}/models endpoint; on shape mismatch, falls back to parsing
/// Ollama-style {models:[{name:...}]}.
#[tauri::command]
pub async fn fetch_provider_models(
    config_json: String,
    provider_id: String,
) -> Result<FetchedModels, String> {
    let config: crate::config::ConfigToml =
        serde_json::from_str(&config_json).map_err(|e| format!("Failed to parse config: {}", e))?;
    let provider = config
        .model_providers
        .get(&provider_id)
        .ok_or_else(|| format!("Provider '{}' not found in config", provider_id))?
        .clone();

    let url = models_url_for(&provider.base_url)?;
    let auth = resolve_auth(&provider)?;

    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(FETCH_TIMEOUT_SECS))
        .connect_timeout(std::time::Duration::from_secs(FETCH_TIMEOUT_SECS))
        .user_agent("codex-config/0.1")
        .build()
        .map_err(|e| format!("Failed to build HTTP client: {}", e))?;

    let mut req = client.get(&url);
    if let Some(token) = auth.as_ref() {
        req = req.bearer_auth(token);
    }
    req = req.header("Accept", "application/json");

    let resp = req
        .send()
        .await
        .map_err(|e| format!("Request to {} failed: {}", url, e))?;

    let status = resp.status();
    if !status.is_success() {
        let body = resp.text().await.unwrap_or_default();
        let snippet: String = body.chars().take(200).collect();
        return Err(format!(
            "{} returned HTTP {}: {}{}",
            url,
            status.as_u16(),
            if snippet.is_empty() { "<empty body>".to_string() } else { snippet },
            if body.chars().count() > 200 { "..." } else { "" }
        ));
    }

    let body: serde_json::Value = resp
        .json()
        .await
        .map_err(|e| format!("{}: response was not valid JSON: {}", url, e))?;

    let mut models: Vec<String> = Vec::new();
    if let Some(arr) = body.get("data").and_then(|v| v.as_array()) {
        for m in arr {
            if let Some(id) = m.get("id").and_then(|v| v.as_str()) {
                if !id.is_empty() { models.push(id.to_string()); }
            }
        }
    }
    if models.is_empty() {
        if let Some(arr) = body.get("models").and_then(|v| v.as_array()) {
            for m in arr {
                let name = m.get("name").or_else(|| m.get("id")).and_then(|v| v.as_str());
                if let Some(n) = name {
                    if !n.is_empty() { models.push(n.to_string()); }
                }
            }
        }
    }
    if models.is_empty() {
        return Err(format!(
            "{}: response did not contain data[] or models[] with model IDs",
            url
        ));
    }

    let mut seen = std::collections::HashSet::new();
    models.retain(|m| seen.insert(m.clone()));

    let warning = if auth.is_none() {
        Some("No API key (env_key or experimental_bearer_token) - request may have been rejected; if the provider requires auth, the list may be empty or partial".to_string())
    } else if !provider.env_key.is_empty() {
        Some(format!("Used API key from ${}", provider.env_key))
    } else {
        Some("Used experimental_bearer_token (literal value)".to_string())
    };

    Ok(FetchedModels {
        models,
        source_url: url,
        warning,
    })
}
