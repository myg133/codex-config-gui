import { invoke } from '@tauri-apps/api/core';
import { providerModels, fetchingModelsProvider, error as errorStore } from '$stores/config';

import type { ProfileInfo } from '$types/config';
import type { ConfigToml, ValidationResult } from '$types/config';


export interface FetchedModels {
  models: string[];
  source_url: string;
  warning?: string;
}

export async function loadConfig(path?: string): Promise<ConfigToml> {
  const result = await invoke<ConfigToml>('load_config', { path });
  return result;
}

export async function saveConfig(configJson: string, path?: string): Promise<void> {
  await invoke('save_config', { configJson, path });
}

export async function validateConfig(configJson: string): Promise<ValidationResult> {
  const result = await invoke<Record<string, unknown>>('validate_config', { configJson });
  return {
    valid: result.valid as boolean,
    issues: result.issues as ValidationResult['issues'],
  };
}

export async function getConfigPreview(configJson: string): Promise<string> {
  return invoke<string>('get_config_preview', { configJson });
}

export async function openConfigDir(path?: string): Promise<void> {
  await invoke('open_config_dir', { path });
}


export async function listProfiles(dir?: string): Promise<ProfileInfo[]> {
  return invoke<ProfileInfo[]>('list_profiles', { dir });
}

export async function createProfile(name: string, dir?: string): Promise<string> {
  return invoke<string>('create_profile', { name, dir });
}

export async function deleteProfile(path: string): Promise<void> {
  await invoke('delete_profile', { path });
}

/**
 * Open a NEW terminal window and run `codex` with the given profile.
 * Returns the command line that was launched (e.g. "codex -p dev") so the
 * UI can show the user exactly what is about to run.
 */
/**
 * Open a NEW terminal window and run `codex` with the given profile.
 * @param cwd Optional working directory for the spawned process. Empty/null
 *            means "inherit from parent" (no current_dir set).
 */
export async function runCodexWithProfile(path: string, cwd?: string): Promise<string> {
  return invoke<string>('run_codex_with_profile', { path, cwd });
}

export async function fetchProviderModels(configJson: string, providerId: string): Promise<FetchedModels> {
  return invoke<FetchedModels>('fetch_provider_models', { configJson, providerId });
}

/**
 * Fetch the model list for a provider and write the result into the
 * providerModels cache. No-op (returns null) when the provider id is empty.
 * Returns the error message if the fetch failed, or null on success.
 */
export async function refreshProviderModels(
  providerId: string,
  configJson: string
): Promise<string | null> {
  if (!providerId) return null;
  fetchingModelsProvider.set(providerId);
  try {
    const r = await fetchProviderModels(configJson, providerId);
    providerModels.update((m) => ({
      ...m,
      [providerId]: { models: r.models, source_url: r.source_url, warning: r.warning, fetched_at: Date.now() },
    }));
    errorStore.set(null);
    return null;
  } catch (e) {
    const msg = typeof e === 'string' ? e : (e as Error)?.message ?? String(e);
    return msg;
  } finally {
    fetchingModelsProvider.set(null);
  }
}

/**
 * Reset all UI-only caches and transient state tied to the previous
 * loaded file. Call this BEFORE swapping in the new config so that:
 *   1. Stale fetched-model lists don't appear under providers that
 *      happen to share a key with the previous file.
 *   2. Error states from a previous load don't bleed into the new one.
 */
export function resetLoadedState() {
  providerModels.set({});
  fetchingModelsProvider.set(null);
  errorStore.set(null);
}
