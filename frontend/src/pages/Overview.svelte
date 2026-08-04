<script lang="ts">
  import { config, configPath, isLoading, error, unsavedChanges } from '$stores/config';
  import { applyLoadedConfig } from '$lib/apply-loaded-config';
  import { listProfiles, deleteProfile, runCodexWithProfile, createProfile } from '$lib/tauri-api';
  import { open as openDialog, save as saveDialog } from '@tauri-apps/plugin-dialog';
  import { lang, tFor, type Lang } from '$lib/i18n';
  import type { ProfileInfo } from '$types/config';

  const cfg = $derived($config);
  const providerCount = $derived(Object.keys(cfg.model_providers ?? {}).length);
  const inFileProfileCount = $derived(Object.keys(cfg.profiles ?? {}).length);
  const activeProvider = $derived(
    cfg.model_provider
      ? (cfg.model_providers?.[cfg.model_provider]?.name || cfg.model_provider)
      : '',
  );
  const activeInFileProfile = $derived(
    cfg.profile
      ? cfg.profile
      : '',
  );

  function displayNameFromPath(p: string | null): string {
    if (!p) return tFor($lang, 'common.default');
    const fileName = p.split(/[\\/]/).pop() ?? '';
    if (fileName === 'config.toml') return tFor($lang, 'common.default');
    if (fileName.endsWith('.config.toml')) return fileName.slice(0, -'.config.toml'.length);
    if (fileName.endsWith('.toml')) return fileName.slice(0, -'.toml'.length);
    return fileName;
  }
  const currentName = $derived(displayNameFromPath($configPath));

  let profiles = $state<ProfileInfo[]>([]);
  let profilesLoading = $state(false);
  let runMessage = $state<string | null>(null);
  let launchedCmd = $state<string | null>(null);
  let runDialogProfile = $state<ProfileInfo | null>(null);
  let runDialogCwd = $state("");

  async function refreshProfiles() {
    profilesLoading = true;
    try { profiles = await listProfiles(); }
    catch (e) { console.warn('listProfiles failed:', e); profiles = []; }
    finally { profilesLoading = false; }
  }
  $effect(() => { refreshProfiles(); });

  async function handleNewProfile() {
    try {
      const selected = await saveDialog({
        title: tFor($lang, 'models.title'),
        defaultPath: 'new-profile.config.toml',
        filters: [{ name: 'TOML', extensions: ['toml'] }],
      });
      if (typeof selected !== 'string') return;
      const stem = selected.split(/[\\/]/).pop()?.replace(/\.config\.toml$/i, '').replace(/\.toml$/i, '') ?? 'new-profile';
      const created = await createProfile(stem);
      await applyLoadedConfig(created);
      await refreshProfiles();
    } catch (e) { $error = e as string; }
  }

  async function handleLoadProfileDialog() {
    try {
      const selected = await openDialog({
        multiple: false,
        directory: false,
        title: tFor($lang, 'filebar.load.title'),
        filters: [
          { name: 'TOML', extensions: ['toml'] },
          { name: 'All files', extensions: ['*'] },
        ],
      });
      if (typeof selected === 'string') {
        await applyLoadedConfig(selected);
        await refreshProfiles();
      }
    } catch (e) { console.warn('Load profile dialog failed:', e); }
  }

  async function handleLoadFileProfile(p: ProfileInfo) {
    try { await applyLoadedConfig(p.path); $error = null; }
    catch (e) { $error = e as string; }
  }

  async function handleDeleteFileProfile(p: ProfileInfo) {
    const l: Lang = $lang;
    const isDefault = p.name === tFor(l, 'common.default');
    const msg = isDefault
      ? tFor(l, 'overview.delete.confirm.def') + p.path + tFor(l, 'overview.delete.confirm.def2')
      : tFor(l, 'overview.delete.confirm') + p.name + tFor(l, 'overview.delete.confirm2');
    if (!confirm(msg)) return;
    try {
      await deleteProfile(p.path);
      if ($configPath === p.path) $configPath = null;
      await refreshProfiles();
    } catch (e) { $error = e as string; }
  }

  async function handleRunFileProfile(p: ProfileInfo) {
    // Show the dialog; actual launch is delegated to handleConfirmRun.
    openRunDialog(p);
  }
  async function handleConfirmRun() {
    const p = runDialogProfile;
    if (!p) return;
    const cwd = runDialogCwd.trim();
    try {
      localStorage.setItem('codex.config.lastRunCwd', cwd || dirnameOf(p.path));
    } catch {}
    closeRunDialog();
    runMessage = null;
    launchedCmd = null;
    try {
      const cmd = await runCodexWithProfile(p.path, cwd);
      runMessage = tFor($lang, 'overview.run.ok');
      launchedCmd = cmd;
      setTimeout(() => { runMessage = null; launchedCmd = null; }, 6000);
    } catch (e) {
      runMessage = tFor($lang, 'overview.run.fail') + (typeof e === 'string' ? e : (e as Error)?.message ?? String(e));
      setTimeout(() => { runMessage = null; }, 10000);
    }
  }

  function dirnameOf(p: string): string {
    const parts = p.replace(/\\/g, '/').split('/');
    parts.pop();
    return parts.join('/') || '.';
  }
  function basenameOf(p: string): string {
    return p.replace(/\\/g, '/').split('/').pop() ?? p;
  }
  function formatSize(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  }

  function defaultCwd(p: ProfileInfo): string {
    try {
      const last = localStorage.getItem('codex.config.lastRunCwd');
      if (last) return last;
    } catch {}
    return dirnameOf(p.path);
  }
  function openRunDialog(p: ProfileInfo) {
    runDialogProfile = p;
    runDialogCwd = defaultCwd(p);
  }
  let pickerError = $state<string | null>(null);
  async function pickDirectory() {
    pickerError = null;
    try {
      const seed = (runDialogCwd && runDialogCwd.length > 0) ? runDialogCwd : undefined;
      const selected = await openDialog({
        directory: true,
        multiple: false,
        defaultPath: seed,
        title: tFor($lang, 'overview.run.dialog.cwd'),
      });
      if (typeof selected === 'string' && selected.length > 0) {
        runDialogCwd = selected;
        pickerError = null;
      }
    } catch (e: any) {
      const msg = (typeof e === 'string' ? e : e?.message ?? String(e)) || '';
      pickerError = msg || 'openDialog failed';
      console.warn('Directory picker failed:', e);
    }
  }
  function closeRunDialog() {
    runDialogProfile = null;
    runDialogCwd = '';
  }
  function formatDate(iso: string): string {
    if (!iso) return '';
    try { return new Date(iso).toLocaleString(); } catch { return iso; }
  }
  /**
   * Show just the drive/root + last segment, hiding the middle parts.
   *   "C:\Users\myg133\.codex"          -> "C:\…\.codex"
   *   "D:\MyCodes\Rust\codex-config"    -> "D:\…\codex-config"
   *   "/home/user/work"                   -> "/…/work"
   *   "subdir/file"                       -> "subdir/file"
   */
  function shortenPath(p) {
    if (!p) return "";
    const isWindowsDrive = /^[A-Za-z]:/.test(p);
    const isAbsPosix = p.startsWith("/");
    const parts = p.split(/[\\\/]/).filter(Boolean);
    if (parts.length <= 1) return p;
    const head = parts[0];
    const tail = parts[parts.length - 1];
    const sep = isWindowsDrive ? "\\" : "/";
    if (parts.length === 2) {
      if (isWindowsDrive) return head + sep + tail;
      if (isAbsPosix) return sep + head + sep + tail;
      return head + sep + tail;
    }
    if (isWindowsDrive) return head + sep + "\u2026" + sep + tail;
    if (isAbsPosix) return sep + head + sep + "\u2026" + sep + tail;
    return head + sep + "\u2026" + sep + tail;
  }
  const passthroughFields = $derived([
    { key: 'mcp_servers', value: cfg.mcp_servers },
    { key: 'hooks', value: cfg.hooks },
    { key: 'features', value: cfg.features },
    { key: 'tui', value: cfg.tui },
    { key: 'tools', value: cfg.tools },
  ].filter((f) => f.value !== undefined && f.value !== null));
</script>

<div class="overview">
  <h1>{tFor($lang, 'overview.title')}</h1>
  <p class="page-desc">
    {tFor($lang, 'overview.desc')}
    (<a href="https://learn.chatgpt.com/docs/config-schema.json" target="_blank" rel="noopener">config-schema.json</a>).
    {tFor($lang, 'overview.desc2')}
    <code>passthrough</code>
    {tFor($lang, 'overview.desc4')}
  </p>

  <section class="current-card" class:dirty={$unsavedChanges}>
    <div class="current-header">
      <span class="current-label">{tFor($lang, 'overview.current.label')}</span>
      <span class="status-pill" class:saved={!$unsavedChanges} class:dirty={$unsavedChanges}>
        {$unsavedChanges ? tFor($lang, 'common.unsaved') : tFor($lang, 'common.saved')}
      </span>
    </div>
    <div class="current-name">
      <span class="name-icon">{tFor($lang, 'overview.current.icon')}</span>
      <span class="name-text">{currentName}</span>
      <span class="name-tag">file profile</span>
    </div>
    <div class="current-path" title={$configPath ?? tFor($lang, 'overview.current.unloaded')}>
      📄 {$configPath ?? tFor($lang, 'overview.current.unloaded')}
    </div>
    <div class="current-grid">
      <div class="current-row">
        <span class="row-label">{tFor($lang, 'overview.current.profile_field')}</span>
        <code>{activeInFileProfile || tFor($lang, 'overview.current.no_profile')}</code>
      </div>
    </div>
    <div class="current-actions">
      <button class="btn btn-outline" onclick={handleLoadProfileDialog} disabled={$isLoading}>
        {tFor($lang, 'overview.current.loadbtn')}
      </button>
      {#if $configPath}
        <button class="btn btn-primary" onclick={() => $configPath && handleRunFileProfile({ name: currentName, path: $configPath, size: 0, modified: '' })} disabled={$isLoading}>
          {tFor($lang, 'overview.current.runbtn')}
        </button>
      {/if}
    </div>
  </section>

  <details class="explainer">
    <summary>💡 {tFor($lang, 'overview.how.title')}</summary>
    <ul>
      <li>
        <strong>{tFor($lang, 'overview.how.t1')}<code>{tFor($lang, 'overview.how.t2')}</code>{tFor($lang, 'overview.how.t3')}</strong>
      </li>
      <li>
        <strong>{tFor($lang, 'overview.how.t4')}<code>{tFor($lang, 'overview.how.t5')}</code>{tFor($lang, 'overview.how.t6')}</strong>
      </li>
      <li>
        {tFor($lang, 'overview.how.t7')}<strong>{tFor($lang, 'overview.how.t8')}</strong>{tFor($lang, 'overview.how.t9')}
        {tFor($lang, 'overview.how.t10')}<code>{tFor($lang, 'overview.how.t11')}</code>{tFor($lang, 'overview.how.t12')}
      </li>
    </ul>
  </details>

  <h2>{tFor($lang, 'overview.section.core')}</h2>
  <div class="summary-grid">
    <div class="summary-card">
      <div class="card-icon">🧠</div>
      <div class="card-content">
        <h3>{tFor($lang, 'overview.card.model')}</h3>
        <div class="card-details">
          <span class="detail-item"><strong>model:</strong> <code>{cfg.model || '—'}</code></span>
          {#if activeProvider}
            <span class="detail-item"><strong>model_provider:</strong> <code>{activeProvider}</code></span>
          {/if}
        </div>
      </div>
    </div>
    <div class="summary-card">
      <div class="card-icon">👤</div>
      <div class="card-content">
        <h3>{tFor($lang, 'overview.card.profile')}</h3>
        <div class="card-details">
          <span class="detail-item"><strong>profile:</strong> <code>{cfg.profile || '—'}</code></span>
          <span class="stat">{inFileProfileCount} in-file overlays</span>
        </div>
      </div>
    </div>
    <div class="summary-card">
      <div class="card-icon">🧠</div>
      <div class="card-content">
        <h3>{tFor($lang, 'overview.card.providers')}</h3>
        <div class="card-details">
          <span class="stat">{providerCount} providers</span>
        </div>
      </div>
    </div>
    <div class="summary-card">
      <div class="card-icon">📋</div>
      <div class="card-content">
        <h3>{tFor($lang, 'overview.card.behaviour')}</h3>
        <div class="card-details">
          {#if cfg.sandbox_mode}<span class="detail-item"><strong>sandbox_mode:</strong> <code>{cfg.sandbox_mode}</code></span>{/if}
          {#if cfg.web_search}<span class="detail-item"><strong>web_search:</strong> <code>{cfg.web_search}</code></span>{/if}
          {#if cfg.personality}<span class="detail-item"><strong>personality:</strong> <code>{cfg.personality}</code></span>{/if}
          {#if cfg.model_reasoning_effort}<span class="detail-item"><strong>reasoning_effort:</strong> <code>{cfg.model_reasoning_effort}</code></span>{/if}
          {#if cfg.model_verbosity}<span class="detail-item"><strong>model_verbosity:</strong> <code>{cfg.model_verbosity}</code></span>{/if}
          {#if cfg.model_reasoning_summary}<span class="detail-item"><strong>reasoning_summary:</strong> <code>{cfg.model_reasoning_summary}</code></span>{/if}
        </div>
      </div>
    </div>
  </div>

  {#if cfg.instructions || cfg.developer_instructions}
    <h2>{tFor($lang, 'overview.section.instr')}</h2>
    <div class="instruction-grid">
      {#if cfg.instructions}
        <div class="instruction-card">
          <h3>instructions</h3>
          <pre class="instruction-body">{cfg.instructions}</pre>
        </div>
      {/if}
      {#if cfg.developer_instructions}
        <div class="instruction-card">
          <h3>developer_instructions</h3>
          <pre class="instruction-body">{cfg.developer_instructions}</pre>
        </div>
      {/if}
    </div>
  {/if}

  <div class="profiles-section">
    <div class="section-header">
      <h2>{tFor($lang, 'overview.section.infile_profiles')}</h2>
      <span class="section-count">{inFileProfileCount} overlays</span>
    </div>
    <p class="section-desc">
      {tFor($lang, 'overview.section.infile_profiles.desc')}<code>{tFor($lang, 'overview.section.infile_profiles.desc2')}</code>{tFor($lang, 'overview.section.infile_profiles.desc3')}<code>{tFor($lang, 'overview.section.infile_profiles.desc4')}</code>{tFor($lang, 'overview.section.infile_profiles.desc5')}
      {inFileProfileCount > 0 ? `👉 Sidebar → ${tFor($lang, 'nav.profile')}` : ''}
    </p>

    {#if inFileProfileCount === 0}
      <p class="empty-state">
        {tFor($lang, 'overview.infile.empty')}<br/>
        <span class="muted">
          {tFor($lang, 'overview.infile.empty.hint')}<strong>{tFor($lang, 'overview.infile.empty.hint2')}</strong>{tFor($lang, 'overview.infile.empty.hint3')}
        </span>
      </p>
    {:else}
      <div class="infile-list">
        {#each Object.entries($config.profiles) as [id, p] (id)}
          {@const isActive = $config.profile === id}
          <div class="infile-card" class:active={isActive}>
            <div class="infile-name">
              {id}
              {#if isActive}<span class="badge-active">● {tFor($lang, 'common.loaded')}</span>{/if}
            </div>
            <div class="infile-fields">
              {#if p.model}<span><strong>model:</strong> <code>{p.model}</code></span>{/if}
              {#if p.model_provider}<span><strong>model_provider:</strong> <code>{p.model_provider}</code></span>{/if}

              {#if p.sandbox_mode}<span><strong>sandbox_mode:</strong> <code>{p.sandbox_mode}</code></span>{/if}
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>

  <div class="profiles-section">
    <div class="section-header">
      <h2>{tFor($lang, 'overview.section.file_profiles')}</h2>
      <div class="section-actions">
        <button class="btn btn-outline" onclick={handleNewProfile} disabled={$isLoading}>➕ {tFor($lang, 'common.add')}</button>
        <button class="btn btn-outline" onclick={handleLoadProfileDialog} disabled={$isLoading}>{tFor($lang, 'filebar.load.label')}</button>
        <button class="btn btn-outline" onclick={refreshProfiles} disabled={profilesLoading}>
          {profilesLoading ? tFor($lang, 'common.loading') : `🔄 ${tFor($lang, 'common.refresh')}`}
        </button>
      </div>
    </div>
    <p class="section-desc">
      {tFor($lang, 'overview.section.file_profiles.desc')}<code>~/.codex/&lt;name&gt;.config.toml</code>{tFor($lang, 'overview.section.file_profiles.desc2')}<code>{tFor($lang, 'overview.section.file_profiles.desc3')}</code>{tFor($lang, 'overview.section.file_profiles.desc4')}
    </p>

    {#if runDialogProfile}
      <div class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="run-dialog-title">
        <div class="modal-card">
          <h3 id="run-dialog-title">{tFor($lang, 'overview.run.dialog.title')}</h3>
          <dl class="modal-list">
            <dt>{tFor($lang, 'overview.run.dialog.profile')}</dt>
            <dd>
              {#if runDialogProfile.name === tFor($lang, 'common.default')}
                <span class="badge-default">{runDialogProfile.name}</span>
              {:else}
                <strong class="profile-name-large">{runDialogProfile.name}</strong>
              {/if}
            </dd>
            <dt>{tFor($lang, 'overview.run.dialog.cwd')}</dt>
            <dd>
              <div class="cwd-selector">
                {#if runDialogCwd}
                  <button
                    type="button"
                    class="cwd-picked"
                    onclick={pickDirectory}
                    disabled={$isLoading}
                    title={tFor($lang, 'overview.run.dialog.repick')}
                  >
                    <span class="cwd-icon">📁</span>
                    <code class="cwd-path" title={runDialogCwd}>{shortenPath(runDialogCwd)}</code>
                    <span class="cwd-edit-hint">{tFor($lang, 'overview.run.dialog.repick')}</span>
                  </button>
                  <button
                    type="button"
                    class="cwd-clear-btn"
                    onclick={() => { runDialogCwd = ''; }}
                    title={tFor($lang, 'overview.run.dialog.clear')}
                    disabled={$isLoading}
                  >✕</button>
                {:else}
                  <button
                    type="button"
                    class="cwd-pick-empty"
                    onclick={pickDirectory}
                    disabled={$isLoading}
                  >
                    <span class="cwd-icon">📁</span>
                    <span>{tFor($lang, 'overview.run.dialog.browse')}</span>
                  </button>
                {/if}
              </div>
              {#if pickerError}
                <p class="hint error" role="alert">⚠ {pickerError}</p>
              {:else if !runDialogCwd}
                <p class="hint">{tFor($lang, 'overview.run.dialog.cwd.emptyhint')}</p>
              {:else}
                <p class="hint">{tFor($lang, 'overview.run.dialog.cwd.hint')}</p>
              {/if}
            </dd>
            <dt>{tFor($lang, 'overview.run.dialog.preview')}</dt>
            <dd><code class="preview-cmd">codex {runDialogProfile.name !== tFor($lang, 'common.default') ? '-p ' + runDialogProfile.name : ''}</code></dd>
          </dl>
          <div class="modal-actions">
            <button type="button" class="btn btn-outline" onclick={closeRunDialog}>{tFor($lang, 'overview.run.dialog.cancel')}</button>
            <button type="button" class="btn btn-primary" onclick={handleConfirmRun} disabled={$isLoading}>{tFor($lang, 'overview.run.dialog.confirm')}</button>
          </div>
        </div>
      </div>
    {/if}
    {#if runMessage}
        <div class="run-banner" role="status">
          <span>{runMessage}</span>
          <code class="run-cmd">{launchedCmd ?? ''}</code>
        </div>
      {/if}

    {#if profilesLoading && profiles.length === 0}
      <p class="empty-state">{tFor($lang, 'common.loading')}</p>
    {:else if profiles.length === 0}
      <div class="empty-state">
        <p>{tFor($lang, 'overview.empty.profiles')}</p>
        <p class="muted">{tFor($lang, 'overview.empty.profiles2')}<strong>{tFor($lang, 'overview.empty.profiles3')}</strong>{tFor($lang, 'overview.empty.profiles4')}</p>
      </div>
    {:else}
      <div class="profile-list">
        {#each profiles as p (p.path)}
          {@const isActive = $configPath === p.path}
          {@const isDefault = p.name === tFor($lang, 'common.default')}
          <div class="profile-card" class:active={isActive}>
            <div class="profile-info">
              <div class="profile-name">
                {p.name}
                {#if isDefault}<span class="badge-default">{tFor($lang, 'common.default')}</span>{/if}
                {#if isActive}<span class="badge-active">● {tFor($lang, 'common.loaded')}</span>{/if}
              </div>
              <div class="profile-path" title={p.path}>{p.path}</div>
              <div class="profile-meta">{formatSize(p.size)} · modified {formatDate(p.modified)}</div>
            </div>
            <div class="profile-actions">
              <button class="btn btn-small" onclick={() => handleLoadFileProfile(p)} disabled={$isLoading || isActive}>
                {isActive ? `✓ ${tFor($lang, 'common.loaded')}` : `📂 ${tFor($lang, 'common.load')}`}
              </button>
              <button class="btn btn-primary btn-small" onclick={() => handleRunFileProfile(p)} disabled={$isLoading}>
                ▶ {tFor($lang, 'common.run')}
              </button>
              <button class="btn-icon danger" onclick={() => handleDeleteFileProfile(p)}>✕</button>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>

  {#if passthroughFields.length > 0}
    <h2>{tFor($lang, 'overview.section.passthru')}</h2>
    <p class="section-desc">{tFor($lang, 'overview.section.passthru2')}</p>
    <div class="passthrough-list">
      {#each passthroughFields as f (f.key)}
        <div class="passthrough-card">
          <div class="passthrough-header">
            <code class="passthrough-key">{f.key}</code>
            <span class="schema-ref">§schema: {f.key}</span>
          </div>
          <pre class="passthrough-body">{JSON.stringify(f.value, null, 2)}</pre>
        </div>
      {/each}
    </div>
  {/if}

  <h2>{tFor($lang, 'overview.section.refs')}</h2>
  <div class="actions-grid">
    <a class="action-btn" href="https://learn.chatgpt.com/docs/config-schema.json" target="_blank" rel="noopener">📄 config-schema.json</a>
    <a class="action-btn" href="https://learn.chatgpt.com/docs/config-file/config-reference" target="_blank" rel="noopener">📖 config-reference</a>
  </div>
</div>

<style>
  .overview { max-width: 1100px; }
  .overview h1 { font-size: 1.5rem; margin-bottom: 0.5rem; }
  .overview h2 { font-size: 1.1rem; margin: 1.5rem 0 0.75rem; }
  .page-desc { font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 1rem; }
  .page-desc a { color: var(--accent); }
  .page-desc code, .section-desc code { font-size: 0.85em; }
  .section-desc { font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 0.75rem; }

  .explainer { background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 0.5rem; padding: 0.6rem 0.85rem; margin-bottom: 1rem; font-size: 0.85rem; }
  .explainer summary { cursor: pointer; font-weight: 500; color: var(--text-primary); }
  .explainer ul { margin: 0.5rem 0 0 1.2rem; color: var(--text-secondary); }
  .explainer li { margin-bottom: 0.25rem; line-height: 1.5; }
  .explainer code { color: var(--accent); }

  .current-card { background: linear-gradient(135deg, rgba(59, 130, 246, 0.08), rgba(59, 130, 246, 0.02)); border: 2px solid var(--accent); border-radius: 0.75rem; padding: 1rem 1.25rem; margin-bottom: 1.5rem; }
  .current-card.dirty { border-color: var(--warning); }
  .current-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem; }
  .current-label { font-size: 0.65rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--accent); font-weight: 600; }
  .status-pill { font-size: 0.75rem; padding: 0.15rem 0.6rem; border-radius: 9999px; font-weight: 500; }
  .status-pill.saved { background: rgba(34, 197, 94, 0.15); color: var(--success); }
  .status-pill.dirty { background: rgba(245, 158, 11, 0.15); color: var(--warning); }
  .current-name { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.4rem; }
  .name-icon { font-size: 1.5rem; }
  .name-text { font-size: 1.5rem; font-weight: 600; color: var(--text-primary); }
  .name-tag { font-size: 0.65rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--text-secondary); background: var(--bg-tertiary); padding: 0.1rem 0.4rem; border-radius: 0.2rem; }
  .current-path { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.75rem; color: var(--text-secondary); margin-bottom: 0.5rem; word-break: break-all; }
  .current-grid { display: flex; flex-direction: column; gap: 0.25rem; margin-bottom: 0.75rem; }
  .current-row { display: flex; align-items: center; gap: 0.5rem; font-size: 0.8rem; }
  .row-label { color: var(--text-secondary); }
  .current-actions { display: flex; gap: 0.5rem; }

  .summary-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 0.75rem; }
  .summary-card { background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 0.5rem; padding: 0.85rem 1rem; display: flex; gap: 0.6rem; align-items: flex-start; }
  .card-icon { font-size: 1.3rem; flex-shrink: 0; }
  .card-content { flex: 1; min-width: 0; }
  .card-content h3 { font-size: 0.9rem; margin-bottom: 0.4rem; }
  .card-details { display: flex; flex-direction: column; gap: 0.2rem; }
  .detail-item { font-size: 0.75rem; color: var(--text-secondary); }
  .stat { font-size: 0.9rem; color: var(--accent); }

  .instruction-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
  .instruction-card { background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 0.5rem; padding: 0.85rem 1rem; }
  .instruction-card h3 { font-size: 0.85rem; margin-bottom: 0.4rem; color: var(--text-secondary); }
  .instruction-body { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.75rem; line-height: 1.5; white-space: pre-wrap; word-break: break-word; max-height: 220px; overflow-y: auto; }

  .profiles-section { margin: 1.5rem 0; }
  .section-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem; flex-wrap: wrap; gap: 0.5rem; }
  .section-header h2 { margin: 0; }
  .section-count { font-size: 0.75rem; color: var(--text-secondary); background: var(--bg-tertiary); padding: 0.15rem 0.5rem; border-radius: 9999px; }
  .section-actions { display: flex; gap: 0.5rem; }

  .infile-list { display: flex; flex-direction: column; gap: 0.4rem; }
  .infile-card { background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 0.5rem; padding: 0.55rem 0.85rem; }
  .infile-card.active { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent) inset; }
  .infile-name { font-size: 0.9rem; font-weight: 500; margin-bottom: 0.25rem; display: flex; align-items: center; gap: 0.5rem; }
  .infile-fields { display: flex; flex-wrap: wrap; gap: 0.3rem 0.8rem; font-size: 0.75rem; color: var(--text-secondary); }
  .infile-fields span { display: inline-flex; align-items: center; gap: 0.25rem; }
  .badge-active { font-size: 0.65rem; color: var(--success); background: rgba(34, 197, 94, 0.15); padding: 0.1rem 0.4rem; border-radius: 9999px; text-transform: uppercase; }
  .badge-default { font-size: 0.65rem; color: var(--text-secondary); background: var(--bg-tertiary); padding: 0.1rem 0.4rem; border-radius: 9999px; text-transform: uppercase; }

  .run-banner { display: flex; align-items: center; gap: 0.6rem; background: rgba(34, 197, 94, 0.12); border: 1px solid var(--success); color: var(--success); padding: 0.5rem 0.75rem; border-radius: 0.375rem; font-size: 0.85rem; margin-bottom: 0.75rem; }
  .run-cmd { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.75rem; background: var(--bg-tertiary); padding: 0.15rem 0.5rem; border-radius: 0.25rem; color: var(--text-primary); }
  .modal-overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.55); display: flex; align-items: center; justify-content: center; z-index: 1000; }
  .modal-card { background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 0.5rem; padding: 1.5rem 1.75rem; max-width: 540px; width: calc(100% - 2rem); box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5); }
  .modal-card h3 { font-size: 1.1rem; margin-bottom: 1rem; color: var(--text-primary); }
  .modal-list { display: grid; grid-template-columns: max-content 1fr; gap: 0.5rem 0.75rem; margin-bottom: 1rem; }
  .modal-list dt { font-size: 0.7rem; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; align-self: center; }
  .modal-list dd { margin: 0; color: var(--text-primary); font-size: 0.85rem; min-width: 0; }
  .modal-list dd code { background: var(--bg-tertiary); padding: 0.15rem 0.4rem; border-radius: 0.2rem; font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.75rem; word-break: break-all; }
  .preview-cmd { color: var(--accent); }
  .modal-actions { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 1rem; }
  .cwd-selector { display: flex; gap: 0.4rem; align-items: stretch; }
  .cwd-pick-empty, .cwd-picked { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0.85rem; border-radius: 0.35rem; font-size: 0.85rem; cursor: pointer; font-family: inherit; flex: 1; min-width: 0; }
  .cwd-pick-empty { background: var(--accent); color: var(--bg-primary); border: 1px solid var(--accent); justify-content: center; }
  .cwd-pick-empty:hover:not(:disabled) { filter: brightness(1.1); }
  .cwd-pick-empty:disabled, .cwd-picked:disabled { opacity: 0.5; cursor: not-allowed; }
  .cwd-picked { background: var(--bg-tertiary); border: 1px solid var(--border); color: var(--text-primary); justify-content: flex-start; }
  .cwd-picked:hover:not(:disabled) { border-color: var(--accent); }
  .cwd-icon { font-size: 1rem; flex-shrink: 0; }
  .cwd-path { flex: 1; min-width: 0; font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.75rem; color: var(--text-primary); text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 0; background: none; }
  .cwd-edit-hint { font-size: 0.65rem; color: var(--text-secondary); flex-shrink: 0; padding-left: 0.4rem; border-left: 1px solid var(--border); }
  .cwd-clear-btn { padding: 0.4rem 0.6rem; font-size: 0.9rem; color: var(--text-secondary); background: var(--bg-tertiary); border: 1px solid var(--border); border-radius: 0.35rem; cursor: pointer; }
  .cwd-clear-btn:hover:not(:disabled) { color: var(--error); border-color: var(--error); }
  .cwd-clear-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .profile-name-large { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.95rem; color: var(--accent); }
  .empty-state { text-align: center; padding: 1.5rem 1rem; background: var(--bg-secondary); border: 1px dashed var(--border); border-radius: 0.5rem; }
  .empty-state p { margin: 0.2rem 0; }
  .muted { color: var(--text-secondary); font-size: 0.85rem; }
  .profile-list { display: flex; flex-direction: column; gap: 0.5rem; }
  .profile-card { display: flex; align-items: center; gap: 1rem; background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 0.5rem; padding: 0.6rem 0.85rem; }
  .profile-card:hover { border-color: var(--text-secondary); }
  .profile-card.active { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent) inset; }
  .profile-info { flex: 1; min-width: 0; }
  .profile-name { font-size: 0.9rem; font-weight: 500; display: flex; align-items: center; gap: 0.5rem; }
  .profile-path { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.7rem; color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: 0.1rem; }
  .profile-meta { font-size: 0.7rem; color: var(--text-secondary); margin-top: 0.1rem; }
  .profile-actions { display: flex; gap: 0.35rem; flex-shrink: 0; }

  .passthrough-list { display: flex; flex-direction: column; gap: 0.5rem; }
  .passthrough-card { background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 0.5rem; padding: 0.75rem 1rem; }
  .passthrough-header { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; }
  .passthrough-key { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; color: var(--accent); font-size: 0.85rem; }
  .passthrough-body { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.75rem; line-height: 1.5; white-space: pre-wrap; word-break: break-word; max-height: 300px; overflow-y: auto; margin: 0; }

  .schema-ref { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.65rem; color: var(--accent); background: var(--bg-tertiary); padding: 0.05rem 0.3rem; border-radius: 0.2rem; }

  .actions-grid { display: flex; gap: 0.75rem; flex-wrap: wrap; }
  .action-btn { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0.85rem; background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 0.5rem; color: var(--text-primary); text-decoration: none; font-size: 0.85rem; }
  .action-btn:hover { border-color: var(--accent); }

  .btn { padding: 0.35rem 0.7rem; border-radius: 0.375rem; font-size: 0.8rem; cursor: pointer; border: 1px solid transparent; background: var(--bg-tertiary); color: var(--text-primary); font-family: inherit; }
  .btn:hover:not(:disabled) { opacity: 0.85; }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-primary { background: var(--accent); border-color: var(--accent); }
  .btn-outline { background: transparent; border-color: var(--border); }
  .btn-outline:hover:not(:disabled) { background: var(--bg-tertiary); }
  .btn-small { padding: 0.3rem 0.6rem; font-size: 0.75rem; }
  .btn-icon { background: none; border: none; color: var(--text-secondary); cursor: pointer; padding: 0.3rem 0.5rem; border-radius: 0.25rem; font-size: 0.9rem; }
  .btn-icon.danger:hover { color: var(--error); background: var(--bg-tertiary); }
</style>