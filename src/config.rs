use serde::{Deserialize, Serialize};
use std::collections::HashMap;

// =====================================================================
// ConfigToml — top-level config.toml structure.
//
// Every field below corresponds to a property of the official Codex CLI
// config schema, downloaded from
//   https://learn.chatgpt.com/docs/config-schema.json
// (mirrored in this repo as config-schema.json).
//
// Fields we do not (yet) model explicitly are kept in `serde_json::Value`
// "passthrough" form (see `mcp_servers`, `hooks`, `features`, `tui`,
// `tools` below) so the data round-trips losslessly through load/save
// even though we do not have a dedicated editor UI for them yet.
// =====================================================================

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct ConfigToml {
    // ── Core ────────────────────────────────────────────────────
    /// §schema: model — e.g. "gpt-4o", "claude-sonnet-4-20250514"
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub model: String,

    /// §schema: model_provider — key into `model_providers`
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub model_provider: String,

    /// §schema: model_providers — provider definitions
    #[serde(default, skip_serializing_if = "HashMap::is_empty")]
    pub model_providers: HashMap<String, ModelProviderInfo>,

    /// §schema: profile — name of the active profile in `profiles`
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub profile: String,

    /// §schema: profiles — named profile overlays
    #[serde(default, skip_serializing_if = "HashMap::is_empty")]
    pub profiles: HashMap<String, ConfigProfile>,

    // ── Instructions ───────────────────────────────────────────
    /// §schema: instructions — primary system instructions
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub instructions: String,

    /// §schema: developer_instructions — additional developer-supplied
    /// instructions
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub developer_instructions: String,

    // ── Model behavior ─────────────────────────────────────────
    /// §schema: model_reasoning_effort — non-empty string; values are
    /// model-specific
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub model_reasoning_effort: String,

    /// §schema: model_reasoning_summary — one of
    /// "auto" | "concise" | "detailed" | "none"
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub model_reasoning_summary: String,

    /// §schema: model_verbosity — one of "low" | "medium" | "high"
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub model_verbosity: String,

    /// §schema: service_tier — e.g. "default" | "priority" | "flex"
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub service_tier: String,

    // ── Personality / behavior ─────────────────────────────────
    /// §schema: personality — one of "none" | "friendly" | "pragmatic"
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub personality: String,

    // ── Approval & sandbox ─────────────────────────────────────
    /// §schema: approval_policy — one of
    /// "untrusted" | "on-request" | "never" | { granular: ... }
    /// (see `AskForApproval` definition)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub approval_policy: Option<serde_json::Value>,

    /// §schema: sandbox_mode — one of
    /// "read-only" | "workspace-write" | "danger-full-access"
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub sandbox_mode: Option<String>,

    /// §schema: web_search — one of
    /// "disabled" | "cached" | "indexed" | "live"
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub web_search: Option<String>,

    // ── Endpoints ──────────────────────────────────────────────
    /// §schema: chatgpt_base_url
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub chatgpt_base_url: String,

    /// §schema: openai_base_url
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub openai_base_url: String,

    // ── Passthrough fields ─────────────────────────────────────
    // We do not model these as Rust structs yet, but we keep the data
    // intact so a user does not lose configuration when round-tripping
    // through this app. Each is stored as `serde_json::Value`.

    /// §schema: mcp_servers — passthrough (no dedicated UI yet)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub mcp_servers: Option<HashMap<String, serde_json::Value>>,

    /// §schema: hooks — passthrough (no dedicated UI yet)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub hooks: Option<serde_json::Value>,

    /// §schema: features — passthrough (no dedicated UI yet)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub features: Option<serde_json::Value>,

    /// §schema: tui — passthrough (no dedicated UI yet)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub tui: Option<serde_json::Value>,

    /// §schema: tools — passthrough (no dedicated UI yet)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub tools: Option<serde_json::Value>,

    // — Workspace permissions ————————
    /// §schema: sandbox_workspace_write — sub-config applied when
    /// sandbox_mode = "workspace-write". Controls writable roots,
    /// network access, and tmp directory exclusions.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub sandbox_workspace_write: Option<SandboxWorkspaceWrite>,

    /// §schema: shell_environment_policy — how to filter env vars
    /// when spawning shell processes.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub shell_environment_policy: Option<ShellEnvironmentPolicy>,

    /// §schema: default_permissions — name of the default
    /// permissions profile to apply.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub default_permissions: Option<String>,

    /// §schema: permissions — named permissions profiles.
    /// The value is a free-form TOML table (the schema defines
    /// PermissionsToml as just "type: object"), so we keep it as
    /// serde_json::Value for round-trip fidelity.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub permissions: Option<std::collections::BTreeMap<String, serde_json::Value>>,
}

// =====================================================================
// ModelProviderInfo
// §schema: definitions.ModelProviderInfo
// =====================================================================

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct ModelProviderInfo {
    /// §schema: ModelProviderInfo.name
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub name: String,

    /// §schema: ModelProviderInfo.base_url
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub base_url: String,

    /// §schema: ModelProviderInfo.env_key
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub env_key: String,

    /// §schema: ModelProviderInfo.env_key_instructions
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub env_key_instructions: String,

    /// §schema: ModelProviderInfo.experimental_bearer_token
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub experimental_bearer_token: String,

    /// §schema: ModelProviderInfo.http_headers
    #[serde(default, skip_serializing_if = "HashMap::is_empty")]
    pub http_headers: HashMap<String, String>,

    /// §schema: ModelProviderInfo.env_http_headers
    #[serde(default, skip_serializing_if = "HashMap::is_empty")]
    pub env_http_headers: HashMap<String, String>,

    /// §schema: ModelProviderInfo.query_params
    #[serde(default, skip_serializing_if = "HashMap::is_empty")]
    pub query_params: HashMap<String, String>,

    /// §schema: ModelProviderInfo.request_max_retries
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub request_max_retries: Option<u32>,

    /// §schema: ModelProviderInfo.stream_idle_timeout_ms
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub stream_idle_timeout_ms: Option<u64>,

    /// §schema: ModelProviderInfo.stream_max_retries
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub stream_max_retries: Option<u32>,

    /// §schema: ModelProviderInfo.websocket_connect_timeout_ms
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub websocket_connect_timeout_ms: Option<u64>,

    /// §schema: ModelProviderInfo.requires_openai_auth
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub requires_openai_auth: Option<bool>,

    /// §schema: ModelProviderInfo.supports_standalone_web_search
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub supports_standalone_web_search: Option<bool>,

    /// §schema: ModelProviderInfo.supports_websockets
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub supports_websockets: Option<bool>,

    /// §schema: ModelProviderInfo.wire_api
    /// Per schema WireApi oneOf, only "responses" is currently valid.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub wire_api: Option<String>,
}

// =====================================================================
// ConfigProfile
// §schema: definitions.ConfigProfile
// =====================================================================

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct ConfigProfile {
    /// §schema: ConfigProfile.model
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub model: String,

    /// §schema: ConfigProfile.model_provider
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub model_provider: String,

    /// §schema: ConfigProfile.instructions
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub instructions: String,

    /// §schema: ConfigProfile.developer_instructions
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub developer_instructions: String,

    /// §schema: ConfigProfile.personality
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub personality: String,

    /// §schema: ConfigProfile.sandbox_mode
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub sandbox_mode: Option<String>,

    /// §schema: ConfigProfile.web_search
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub web_search: Option<String>,

    /// §schema: ConfigProfile.service_tier
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub service_tier: String,

    /// §schema: ConfigProfile.model_reasoning_effort
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub model_reasoning_effort: String,

    /// §schema: ConfigProfile.model_reasoning_summary
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub model_reasoning_summary: String,

    /// §schema: ConfigProfile.model_verbosity
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub model_verbosity: String,

    /// §schema: ConfigProfile.chatgpt_base_url
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub chatgpt_base_url: String,

    /// §schema: ConfigProfile.openai_base_url
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub openai_base_url: String,

    // Passthrough fields for things we do not model yet.
    /// §schema: ConfigProfile.features (passthrough)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub features: Option<serde_json::Value>,

    /// §schema: ConfigProfile.tools (passthrough)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub tools: Option<serde_json::Value>,

    /// §schema: ConfigProfile.tui (passthrough)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub tui: Option<serde_json::Value>,

    /// §schema: ConfigProfile.approval_policy (passthrough)
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub approval_policy: Option<serde_json::Value>,
}

// =====================================================================
// Validation — minimal checks against the schema we model.
// =====================================================================

#[derive(Debug, Clone, Serialize)]
pub struct ValidationIssue {
    pub path: String,
    pub message: String,
    pub severity: String, // "error" | "warning"
}

pub fn validate_config(config: &ConfigToml) -> Vec<ValidationIssue> {
    let mut issues = Vec::new();

    // §schema: sandbox_mode enum
    if let Some(s) = &config.sandbox_mode {
        if !["read-only", "workspace-write", "danger-full-access"].contains(&s.as_str()) {
            issues.push(ValidationIssue {
                path: "sandbox_mode".to_string(),
                message: format!(
                    "Invalid sandbox_mode '{}'. Must be one of: read-only, workspace-write, danger-full-access",
                    s
                ),
                severity: "error".to_string(),
            });
        }
    }

    // §schema: web_search enum
    if let Some(w) = &config.web_search {
        if !["disabled", "cached", "indexed", "live"].contains(&w.as_str()) {
            issues.push(ValidationIssue {
                path: "web_search".to_string(),
                message: format!(
                    "Invalid web_search '{}'. Must be one of: disabled, cached, indexed, live",
                    w
                ),
                severity: "error".to_string(),
            });
        }
    }

    // §schema: personality enum
    if !config.personality.is_empty()
        && !["none", "friendly", "pragmatic"].contains(&config.personality.as_str())
    {
        issues.push(ValidationIssue {
            path: "personality".to_string(),
            message: format!(
                "Invalid personality '{}'. Must be one of: none, friendly, pragmatic",
                config.personality
            ),
            severity: "error".to_string(),
        });
    }

    // §schema: model_verbosity enum
    if !config.model_verbosity.is_empty()
        && !["low", "medium", "high"].contains(&config.model_verbosity.as_str())
    {
        issues.push(ValidationIssue {
            path: "model_verbosity".to_string(),
            message: format!(
                "Invalid model_verbosity '{}'. Must be one of: low, medium, high",
                config.model_verbosity
            ),
            severity: "error".to_string(),
        });
    }

    // §schema: model_reasoning_summary enum
    if !config.model_reasoning_summary.is_empty()
        && !["auto", "concise", "detailed", "none"].contains(&config.model_reasoning_summary.as_str())
    {
        issues.push(ValidationIssue {
            path: "model_reasoning_summary".to_string(),
            message: format!(
                "Invalid model_reasoning_summary '{}'. Must be one of: auto, concise, detailed, none",
                config.model_reasoning_summary
            ),
            severity: "error".to_string(),
        });
    }

    // §schema: model_provider must point to a defined provider
    if !config.model_provider.is_empty()
        && !config.model_providers.contains_key(&config.model_provider)
    {
        issues.push(ValidationIssue {
            path: "model_provider".to_string(),
            message: format!(
                "Active model_provider '{}' is not defined in model_providers",
                config.model_provider
            ),
            severity: "error".to_string(),
        });
    }

    // §schema: profile must point to a defined profile
    if !config.profile.is_empty() && !config.profiles.contains_key(&config.profile) {
        issues.push(ValidationIssue {
            path: "profile".to_string(),
            message: format!(
                "Active profile '{}' is not defined in profiles",
                config.profile
            ),
            severity: "error".to_string(),
        });
    }

    // §schema: each model provider's wire_api must be in { "responses" } (per schema)
    for (id, p) in config.model_providers.iter() {
        if let Some(w) = &p.wire_api {
            if w != "responses" {
                issues.push(ValidationIssue {
                    path: format!("model_providers.{}.wire_api", id),
                    message: format!(
                        "Invalid wire_api '{}'. Per the schema, only 'responses' is currently valid.",
                        w
                    ),
                    severity: "error".to_string(),
                });
            }
        }
    }

    // Each ConfigProfile's model_provider must also resolve
    for (id, prof) in config.profiles.iter() {
        if !prof.model_provider.is_empty()
            && !config.model_providers.contains_key(&prof.model_provider)
        {
            issues.push(ValidationIssue {
                path: format!("profiles.{}.model_provider", id),
                message: format!(
                    "Profile model_provider '{}' is not defined in model_providers",
                    prof.model_provider
                ),
                severity: "error".to_string(),
            });
        }
    }

    issues
}
// =====================================================================
// SandboxWorkspaceWrite
// §schema: definitions.SandboxWorkspaceWrite
// =====================================================================

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct SandboxWorkspaceWrite {
    /// §schema: SandboxWorkspaceWrite.exclude_slash_tmp
    #[serde(default, skip_serializing_if = "is_false")]
    pub exclude_slash_tmp: bool,

    /// §schema: SandboxWorkspaceWrite.exclude_tmpdir_env_var
    #[serde(default, skip_serializing_if = "is_false")]
    pub exclude_tmpdir_env_var: bool,

    /// §schema: SandboxWorkspaceWrite.network_access
    #[serde(default, skip_serializing_if = "is_false")]
    pub network_access: bool,

    /// §schema: SandboxWorkspaceWrite.writable_roots
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub writable_roots: Vec<String>,
}

// =====================================================================
// ShellEnvironmentPolicy
// §schema: definitions.ShellEnvironmentPolicyToml
// =====================================================================

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct ShellEnvironmentPolicy {
    /// §schema: ShellEnvironmentPolicyToml.inherit
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub inherit: Option<String>,

    /// §schema: ShellEnvironmentPolicyToml.exclude
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub exclude: Option<Vec<String>>,

    /// §schema: ShellEnvironmentPolicyToml.include_only
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub include_only: Option<Vec<String>>,

    /// §schema: ShellEnvironmentPolicyToml.set
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub set: Option<std::collections::BTreeMap<String, String>>,

    /// §schema: ShellEnvironmentPolicyToml.ignore_default_excludes
    #[serde(default, skip_serializing_if = "is_false")]
    pub ignore_default_excludes: bool,

    /// §schema: ShellEnvironmentPolicyToml.experimental_use_profile
    #[serde(default, skip_serializing_if = "is_false")]
    pub experimental_use_profile: bool,
}


// =====================================================================
// Helpers for serde skip_serializing_if predicates.
// =====================================================================
fn is_false(b: &bool) -> bool { !*b }
