import { writable, type Writable } from 'svelte/store';
import type { ConfigToml, ValidationResult } from '$types/config';

export const config = writable<ConfigToml>({
  model: '',
  model_provider: '',
  model_providers: {},
  profile: '',
  profiles: {},
  instructions: '',
  developer_instructions: '',
  model_reasoning_effort: '',
  model_reasoning_summary: '',
  model_verbosity: '',
  service_tier: '',
  personality: '',
  chatgpt_base_url: '',
  openai_base_url: '',
});

export const validation = writable<ValidationResult>({
  valid: true,
  issues: [],
});

export const isLoading = writable(false);
export const error = writable<string | null>(null);
export type ActiveTab =
  | 'overview'
  | 'config'
  | 'model'
  | 'profile'
  | 'mcp'
  | 'permissions';
export const activeTab = writable<ActiveTab>('overview');

export const configPath = writable<string | null>(null);
export const previewTOML = writable('');

export const unsavedChanges = writable(false);

/** Per-provider fetched model list (UI-only cache; not persisted to disk). */
export interface ProviderModelCache {
  models: string[];
  source_url: string;
  warning?: string;
  fetched_at: number; // epoch ms
}
export const providerModels = writable<Record<string, ProviderModelCache>>({});
export const fetchingModelsProvider = writable<string | null>(null);

/**
 * JSON snapshot of the last successfully loaded/saved config. Used by the
 * dirty-tracking effect to compute $unsavedChanges (dirty iff current JSON
 * differs from this snapshot). Stays null until the first load/save
 * completes, so that pre-load typing is treated as 'dirty' rather than
 * 'clean'.
 *
 * IMPORTANT: any code path that assigns to $config must also update this
 * snapshot — otherwise the dirty-tracking $effect will flag the freshly
 * loaded file as unsaved. See lib/apply-loaded-config.ts.
 */
export const savedJsonSnapshot = writable<string | null>(null);
