<script lang="ts">
  import Sidebar from '$components/Sidebar.svelte';
  import Overview from '$pages/Overview.svelte';
  import ConfigEditor from '$pages/ConfigEditor.svelte';
  import ProfileEditor from '$pages/ProfileEditor.svelte';
  import ModelProviderEditor from '$pages/ModelProviderEditor.svelte';
  import McpServers from '$pages/McpServers.svelte';
  import WorkspacePermissions from '$pages/WorkspacePermissions.svelte';
  import TOMLPreview from '$components/TOMLPreview.svelte';
  import FileBar from '$components/FileBar.svelte';

  import { activeTab, config, isLoading, error, unsavedChanges, configPath, savedJsonSnapshot, previewTOML, validation } from '$stores/config';
  import { saveConfig, openConfigDir } from '$lib/tauri-api';
  import { configToJson } from '$lib/utils';
  import { applyLoadedConfig, markConfigSaved } from '$lib/apply-loaded-config';

  let showPreview = $state(false);
  let renderError = $state<string | null>(null);


  let previewTimer: ReturnType<typeof setTimeout>;
  // Regenerate the TOML preview. Used by the dirty-tracking effect below.
  async function updatePreview() {
    try {
      const json = configToJson($config);
      const { getConfigPreview } = await import('$lib/tauri-api');
      const toml = await getConfigPreview(json);
      $previewTOML = toml;
    } catch (e) {
      $previewTOML = '';
    }
  }

  // Debounced preview update + dirty tracking.
  // After preview regenerates, compare current config to the last-saved
  // snapshot to decide whether $unsavedChanges should flip to true.
  $effect(() => {
    // Trigger on any config change. ConfigToml is flat — use the whole
    // object as the dep. (Old code referenced $config.config.mode which
    // was the made-up nested structure and would throw on the real schema.)
    const _ = JSON.stringify($config);
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => {
      updatePreview();
      // Dirty iff we have a saved baseline AND current JSON differs from it.
      // savedJsonSnapshot stays null until first successful load/save, so
      // pre-load typing is treated as 'dirty' too (not 'clean').
      const snap = $savedJsonSnapshot;
      if (snap !== null) {
        $unsavedChanges = configToJson($config) !== snap;
      } else {
        $unsavedChanges = true;
      }
    }, 300);
    return () => clearTimeout(previewTimer);
  });

  async function handleLoad(path?: string) {
    $isLoading = true;
    renderError = null;
    try { await applyLoadedConfig(path ?? null); }
    catch (e) { $error = e as string; }
    finally { $isLoading = false; }
  }

  // Internal variant of handleLoad that does NOT touch $error on failure.
  // Used by the auto-load effect so missing default file is silent.
  async function handleLoadSilent(path?: string) {
    $isLoading = true;
    try { await applyLoadedConfig(path ?? null); }
    catch { /* swallow */ }
    finally { $isLoading = false; }
  }

  async function handleSave() {
    $isLoading = true;
    try {
      const json = configToJson($config);
      await saveConfig(json, $configPath ?? undefined);
      await markConfigSaved(json);
    } catch (e) {
      $error = e as string;
    } finally {
      $isLoading = false; }
  }

  async function handleSaveAs(path: string) {
    $isLoading = true;
    try {
      const json = configToJson($config);
      await saveConfig(json, path);
      $configPath = path;
      await markConfigSaved(json);
    } catch (e) {
      $error = e as string;
    } finally {
      $isLoading = false; }
  }


  async function handleOpenDir() {
    await openConfigDir();
  }

  function handleClearError() {
    $error = null;
  }

  function handleTabChange(tab: string) {
    $activeTab = tab as typeof $activeTab;
  }

  // Auto-load on first mount. Tries the default $CODEX_HOME/config.toml.
  // If the file does not exist, loadConfig throws and we silently
  // leave the editor in default state — the user can save to create it.
  let initialLoadDone = false;
  $effect(() => {
    if (initialLoadDone) return;
    initialLoadDone = true;
    handleLoadSilent().catch((e) => {
      // No default config yet — that is fine, just log it.
      console.info("No default config to load:", e);
    });
  });
</script>

<div class="app">
  <FileBar
    onLoad={handleLoad}
    onSave={handleSave}
    onSaveAs={handleSaveAs}
    onOpenDir={handleOpenDir}
  />

  <div class="body">
    <Sidebar
      activeTab={$activeTab}
      onTabChange={handleTabChange}
    />

    <main class="content">
      {#if $error}
        <div class="error-banner" role="alert">
          <span class="error-icon">⚠️</span>
          <span>{$error}</span>
          <button class="close-btn" onclick={handleClearError}>✕</button>
        </div>
      {/if}

      <div class="content-body">
      <div class="page-container">
        <svelte:boundary onerror={(e: any) => { renderError = String(e?.error?.message ?? e?.error ?? e); }}>
          {#if $activeTab === 'overview'}
            <Overview />
          {:else if $activeTab === 'config'}
            <ConfigEditor />
          {:else if $activeTab === 'model'}
            <ModelProviderEditor />
          {:else if $activeTab === 'profile'}
            <ProfileEditor />
          {:else if $activeTab === 'mcp'}
            <McpServers />
          {:else if $activeTab === 'permissions'}
            <WorkspacePermissions />
          {/if}

          {#snippet failed(error, reset)}
            <div class="page-error" role="alert">
              <div class="page-error-icon">⚠️</div>
              <h2>该页面渲染失败</h2>
              <p class="page-error-message">
                {String((error as any)?.message ?? error)}
              </p>
              <div class="page-error-actions">
                <button class="btn btn-outline" onclick={() => reset()}>重置</button>
                <button class="btn" onclick={() => { renderError = null; reset(); }}>关闭</button>
              </div>
              <details class="page-error-detail">
                <summary>诊断信息</summary>
                <pre>{renderError ?? String((error as any)?.stack ?? '')}</pre>
              </details>
            </div>
          {/snippet}
        </svelte:boundary>

        {#if renderError}
          <div class="error-banner" role="status">
            <span>⚠ 上一次渲染错误已记录，详见页面内的「该页面渲染失败」面板</span>
            <button class="close-btn" onclick={() => renderError = null}>✕</button>
          </div>
        {/if}
      </div>

      {#if showPreview}
        <aside class="preview-panel">
          <TOMLPreview />
        </aside>
      {/if}
      </div>
    </main>
  </div>

  <button
    class="preview-toggle"
    class:active={showPreview}
    onclick={() => { showPreview = !showPreview }}
    title="Toggle TOML Preview"
  >
    {showPreview ? '◀' : '▶'}
  </button>
</div>

<style>
  .app {
    display: flex;
    flex-direction: column;
    height: 100vh;
    overflow: hidden;
  }

  .body {
    display: flex;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  .content {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    position: relative;
    min-width: 0;
  }

  .content-body {
    flex: 1;
    display: flex;
    flex-direction: row;
    min-height: 0;
    min-width: 0;
    overflow: hidden;
  }

  .page-container {
    flex: 1;
    overflow-y: auto;
    padding: 1.5rem;
  }

  .error-banner {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.75rem 1rem;
    background: rgba(239, 68, 68, 0.15);
    border-bottom: 1px solid var(--error);
    color: var(--error);
    font-size: 0.875rem;
  }

  .error-icon {
    font-size: 1.1rem;
  }

  .close-btn {
    margin-left: auto;
    background: none;
    border: none;
    color: var(--error);
    cursor: pointer;
    font-size: 1rem;
    padding: 0.25rem 0.5rem;
    border-radius: 0.25rem;
  }

  .close-btn:hover {
    background: rgba(239, 68, 68, 0.2);
  }

  .preview-panel {
    width: 400px;
    border-left: 1px solid var(--border);
    overflow-y: auto;
    flex-shrink: 0;
  }

  .preview-toggle {
    position: fixed;
    top: 50%;
    right: 0;
    transform: translateY(-50%);
    background: var(--bg-secondary);
    border: 1px solid var(--border);
    border-right: none;
    border-radius: 0.5rem 0 0 0.5rem;
    color: var(--text-secondary);
    cursor: pointer;
    padding: 1rem 0.5rem;
    font-size: 0.875rem;
    z-index: 100;
    transition: background 0.2s;
  }

  .preview-toggle:hover {
    background: var(--bg-tertiary);
    color: var(--text-primary);
  }

  .preview-toggle.active {
    right: 400px;
  }
  .page-error { padding: 2rem 1.5rem; margin: 1.5rem auto; max-width: 720px; background: var(--bg-secondary); border: 1px solid var(--error); border-radius: 0.5rem; color: var(--text-primary); }
  .page-error-icon { font-size: 2.5rem; margin-bottom: 0.5rem; }
  .page-error h2 { font-size: 1.25rem; margin-bottom: 0.5rem; color: var(--error); }
  .page-error-message { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.8rem; padding: 0.6rem 0.8rem; background: var(--bg-tertiary); border-radius: 0.35rem; word-break: break-word; }
  .page-error-actions { display: flex; gap: 0.5rem; margin: 1rem 0 0.5rem; }
  .page-error-detail { margin-top: 1rem; font-size: 0.75rem; }
  .page-error-detail pre { background: var(--bg-tertiary); padding: 0.5rem; border-radius: 0.35rem; max-height: 12rem; overflow: auto; white-space: pre-wrap; word-break: break-word; font-size: 0.7rem; }
</style>






