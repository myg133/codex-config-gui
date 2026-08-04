// =====================================================================
// Types for Codex CLI config — strictly aligned with the official
// schema at https://learn.chatgpt.com/docs/config-schema.json
// (mirrored in this repo as config-schema.json).
//
// Every field on the top-level `ConfigToml` and on `ModelProviderInfo` /
// `ConfigProfile` corresponds to a property in the schema.  See the
// `// §schema:` comments for the schema path.
// =====================================================================

// ─── Top-level config (schema: ConfigToml) ──────────────────────

export interface ConfigToml {
  /** §schema: model */
  model: string;
  /** §schema: model_provider */
  model_provider: string;
  /** §schema: model_providers */
  model_providers: Record<string, ModelProviderInfo>;
  /** §schema: profile */
  profile: string;
  /** §schema: profiles */
  profiles: Record<string, ConfigProfile>;

  /** §schema: instructions */
  instructions: string;
  /** §schema: developer_instructions */
  developer_instructions: string;

  /** §schema: model_reasoning_effort */
  model_reasoning_effort: string;
  /** §schema: model_reasoning_summary */
  model_reasoning_summary: string;
  /** §schema: model_verbosity */
  model_verbosity: string;
  /** §schema: service_tier */
  service_tier: string;

  /** §schema: personality */
  personality: string;

  /** §schema: approval_policy (AskForApproval oneOf) */
  approval_policy?: ApprovalPolicy;
  /** §schema: sandbox_mode */
  sandbox_mode?: SandboxMode;
  /** §schema: web_search */
  web_search?: WebSearchMode;

  /** §schema: chatgpt_base_url */
  chatgpt_base_url: string;
  /** §schema: openai_base_url */
  openai_base_url: string;

  // Passthrough — we do not have a dedicated UI yet, but the data
  // round-trips through the app so users do not lose configuration.
  /** §schema: mcp_servers (passthrough) */
  mcp_servers?: Record<string, unknown>;
  /** §schema: hooks (passthrough) */
  hooks?: unknown;
  /** §schema: features (passthrough) */
  features?: Record<string, unknown>;
  /** §schema: tui (passthrough) */
  tui?: Record<string, unknown>;
  /** §schema: tools (passthrough) */
  tools?: Record<string, unknown>;

  // Workspace permissions
  /** §schema: sandbox_workspace_write */
  sandbox_workspace_write?: SandboxWorkspaceWrite;
  /** §schema: shell_environment_policy */
  shell_environment_policy?: ShellEnvironmentPolicy;
  /** §schema: default_permissions */
  default_permissions?: string;
  /** §schema: permissions — named permission profiles. */
  permissions?: Record<string, Record<string, unknown>>;
}

// ─── ModelProviderInfo (§schema: definitions.ModelProviderInfo) ──

export interface ModelProviderInfo {
  /** §schema: ModelProviderInfo.name */
  name: string;
  /** §schema: ModelProviderInfo.base_url */
  base_url: string;
  /** §schema: ModelProviderInfo.env_key */
  env_key: string;
  /** §schema: ModelProviderInfo.env_key_instructions */
  env_key_instructions: string;
  /** §schema: ModelProviderInfo.experimental_bearer_token */
  experimental_bearer_token: string;
  /** §schema: ModelProviderInfo.http_headers */
  http_headers: Record<string, string>;
  /** §schema: ModelProviderInfo.env_http_headers */
  env_http_headers: Record<string, string>;
  /** §schema: ModelProviderInfo.query_params */
  query_params: Record<string, string>;
  /** §schema: ModelProviderInfo.request_max_retries */
  request_max_retries?: number;
  /** §schema: ModelProviderInfo.stream_idle_timeout_ms */
  stream_idle_timeout_ms?: number;
  /** §schema: ModelProviderInfo.stream_max_retries */
  stream_max_retries?: number;
  /** §schema: ModelProviderInfo.websocket_connect_timeout_ms */
  websocket_connect_timeout_ms?: number;
  /** §schema: ModelProviderInfo.requires_openai_auth */
  requires_openai_auth?: boolean;
  /** §schema: ModelProviderInfo.supports_standalone_web_search */
  supports_standalone_web_search?: boolean;
  /** §schema: ModelProviderInfo.supports_websockets */
  supports_websockets?: boolean;
  /** §schema: ModelProviderInfo.wire_api — only "responses" is valid per schema */
  wire_api?: 'responses';
}

// ─── ConfigProfile (§schema: definitions.ConfigProfile) ─────────

export interface ConfigProfile {
  /** §schema: ConfigProfile.model */
  model: string;
  /** §schema: ConfigProfile.model_provider */
  model_provider: string;
  /** §schema: ConfigProfile.instructions */
  instructions: string;
  /** §schema: ConfigProfile.developer_instructions */
  developer_instructions: string;
  /** §schema: ConfigProfile.personality */
  personality: string;
  /** §schema: ConfigProfile.sandbox_mode */
  sandbox_mode?: SandboxMode;
  /** §schema: ConfigProfile.web_search */
  web_search?: WebSearchMode;
  /** §schema: ConfigProfile.service_tier */
  service_tier: string;
  /** §schema: ConfigProfile.model_reasoning_effort */
  model_reasoning_effort: string;
  /** §schema: ConfigProfile.model_reasoning_summary */
  model_reasoning_summary: string;
  /** §schema: ConfigProfile.model_verbosity */
  model_verbosity: string;
  /** §schema: ConfigProfile.chatgpt_base_url */
  chatgpt_base_url: string;
  /** §schema: ConfigProfile.openai_base_url */
  openai_base_url: string;
  /** §schema: ConfigProfile.approval_policy (passthrough) */
  approval_policy?: ApprovalPolicy;
  /** §schema: ConfigProfile.features (passthrough) */
  features?: Record<string, unknown>;
  /** §schema: ConfigProfile.tools (passthrough) */
  tools?: Record<string, unknown>;
  /** §schema: ConfigProfile.tui (passthrough) */
  tui?: Record<string, unknown>;
}

// ─── Enums (from schema) ───────────────────────────────────────

/** §schema: SandboxMode — read-only | workspace-write | danger-full-access */
export type SandboxMode = 'read-only' | 'workspace-write' | 'danger-full-access';
export const SANDBOX_MODE_OPTIONS: SandboxMode[] = [
  'read-only',
  'workspace-write',
  'danger-full-access',
];

/** §schema: WebSearchMode — disabled | cached | indexed | live */
export type WebSearchMode = 'disabled' | 'cached' | 'indexed' | 'live';
export const WEB_SEARCH_MODE_OPTIONS: WebSearchMode[] = [
  'disabled',
  'cached',
  'indexed',
  'live',
];

/** §schema: Personality — none | friendly | pragmatic */
export type Personality = 'none' | 'friendly' | 'pragmatic';
export const PERSONALITY_OPTIONS: Personality[] = ['none', 'friendly', 'pragmatic'];

/** §schema: Verbosity — low | medium | high */
export type Verbosity = 'low' | 'medium' | 'high';
export const VERBOSITY_OPTIONS: Verbosity[] = ['low', 'medium', 'high'];

/** §schema: ReasoningSummary — auto | concise | detailed | none */
export type ReasoningSummary = 'auto' | 'concise' | 'detailed' | 'none';
export const REASONING_SUMMARY_OPTIONS: ReasoningSummary[] = [
  'auto',
  'concise',
  'detailed',
  'none',
];

/**
 * §schema: AskForApproval
 * oneOf: "untrusted" | "on-request" | "never" | { granular: ... }
 */
export type ApprovalPolicy =
  | 'untrusted'
  | 'on-request'
  | 'never'
  | { granular: GranularApprovalConfig };

/** §schema: GranularApprovalConfig — fine-grained approval controls */
export interface GranularApprovalConfig {
  // Per-category boolean toggles. See schema for the full list.
  // We model only the most common ones; anything unknown round-trips
  // through `passthrough`.
  sandbox_file_read?: boolean;
  sandbox_file_write?: boolean;
  sandbox_network?: boolean;
  [key: string]: unknown;
}

// ─── ProfileInfo (returned by Rust list_profiles) ──────────────

export interface ProfileInfo {
  /** Display name (the file stem, e.g. "production" for production.config.toml) */
  name: string;
  /** Absolute path to the profile file */
  path: string;
  /** File size in bytes */
  size: number;
  /** Last modified time, ISO 8601, may be empty */
  modified: string;
}

// SandboxWorkspaceWrite (§schema: definitions.SandboxWorkspaceWrite)

export interface SandboxWorkspaceWrite {
  /** §schema: SandboxWorkspaceWrite.exclude_slash_tmp */
  exclude_slash_tmp?: boolean;
  /** §schema: SandboxWorkspaceWrite.exclude_tmpdir_env_var */
  exclude_tmpdir_env_var?: boolean;
  /** §schema: SandboxWorkspaceWrite.network_access */
  network_access?: boolean;
  /** §schema: SandboxWorkspaceWrite.writable_roots */
  writable_roots?: string[];
}

// ShellEnvironmentPolicy (§schema: definitions.ShellEnvironmentPolicyToml)

export interface ShellEnvironmentPolicy {
  /** inherit — all | core | none */
  inherit?: string;
  /** exclude (regex list) */
  exclude?: string[];
  /** include_only (regex list) */
  include_only?: string[];
  /** set */
  set?: Record<string, string>;
  /** ignore_default_excludes */
  ignore_default_excludes?: boolean;
  /** experimental_use_profile */
  experimental_use_profile?: boolean;
}

// RawMcpServerConfig (§schema: definitions.RawMcpServerConfig)

export interface RawMcpServerConfig {
  /** command — binary to spawn (stdio transport) */
  command?: string;
  /** args — argv for command */
  args?: string[];
  /** cwd — working directory for command */
  cwd?: string;
  /** env — extra env vars */
  env?: Record<string, string>;
  /** env_vars — list of named env vars to pass through */
  env_vars?: Array<{ name: string; value?: string; required?: boolean }>;
  /** url — connect to remote MCP server (HTTP/SSE) */
  url?: string;
  /** http_headers — extra headers for url transport */
  http_headers?: Record<string, string>;
  /** env_http_headers — headers whose values come from env vars */
  env_http_headers?: Record<string, string>;
  /** bearer_token_env_var — name of env var holding a bearer token */
  bearer_token_env_var?: string;
  /** enabled — whether this server is active */
  enabled?: boolean;
  /** required — fail startup if this server is missing */
  required?: boolean;
  /** scopes — OAuth scopes */
  scopes?: string[];
  /** startup_timeout_ms — server boot timeout (ms) */
  startup_timeout_ms?: number;
  /** startup_timeout_sec — server boot timeout (s) */
  startup_timeout_sec?: number;
  /** tool_timeout_sec — per-tool timeout (s) */
  tool_timeout_sec?: number;
  /** enabled_tools / disabled_tools — tool filtering */
  enabled_tools?: string[];
  disabled_tools?: string[];
  /** supports_parallel_tool_calls */
  supports_parallel_tool_calls?: boolean;
  /** default_tools_approval_mode */
  default_tools_approval_mode?: string;
  /** tools — per-tool config */
  tools?: Record<string, McpServerToolConfig>;
  /** name — legacy display-name field */
  name?: string;
  /** environment_id */
  environment_id?: string;
  /** oauth_resource */
  oauth_resource?: string;
  [key: string]: unknown;
}

export interface McpServerToolConfig {
  enabled?: boolean;
  [key: string]: unknown;
}
