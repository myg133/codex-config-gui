import {
  config,
  configPath,
  savedJsonSnapshot,
  unsavedChanges,
} from '$stores/config';
import { loadConfig, resetLoadedState } from '$lib/tauri-api';
import { configToJson } from '$lib/utils';
import { getConfigPreview } from '$lib/tauri-api';
import { previewTOML } from '$stores/config';

/**
 * Single source of truth for "swap in a newly loaded config file".
 *
 * Every code path that loads a config (FileBar button, auto-load on mount,
 * Overview profile-file picker, New Profile, etc.) must funnel through here
 * so that:
 *   1. UI-only caches (providerModels, fetchingModelsProvider, error) get
 *      reset BEFORE the new config is published, so stale fetches don't
 *      leak across files.
 *   2. savedJsonSnapshot is refreshed to the new file's JSON, so the
 *      dirty-tracking $effect doesn't flag the freshly loaded file as
 *      "unsaved".
 *   3. The TOML preview is regenerated.
 */
export async function applyLoadedConfig(path: string | null): Promise<void> {
  // 1. Reset transient state BEFORE swapping in the new config.
  resetLoadedState();
  // 2. Fetch the config from disk.
  const loaded = await loadConfig(path ?? undefined);
  // 3. Publish the new config + path together, and refresh the snapshot.
  config.set(loaded);
  configPath.set(path);
  const json = configToJson(loaded);
  savedJsonSnapshot.set(json);
  unsavedChanges.set(false);
  // 4. Re-render the TOML preview so it matches the new file.
  try {
    const toml = await getConfigPreview(json);
    previewTOML.set(toml);
  } catch {
    previewTOML.set('');
  }
}

/**
 * Swap the snapshot to the current config (call after a successful save).
 * Resets unsavedChanges and re-renders the preview.
 */
export async function markConfigSaved(json: string): Promise<void> {
  savedJsonSnapshot.set(json);
  unsavedChanges.set(false);
  try {
    const toml = await getConfigPreview(json);
    previewTOML.set(toml);
  } catch {
    previewTOML.set('');
  }
}
