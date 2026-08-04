<script lang="ts">
  import { open, save } from '@tauri-apps/plugin-dialog';
  import { isLoading, unsavedChanges, configPath } from '$stores/config';
  import { lang, tFor, type Lang } from '$lib/i18n';

  let {
    onLoad,
    onSave,
    onSaveAs,
    onOpenDir,
  }: {
    onLoad: (path?: string) => Promise<void>;
    onSave: () => Promise<void>;
    onSaveAs: (path: string) => Promise<void>;
    onOpenDir: () => Promise<void>;
  } = $props();

  function setLang(l: Lang) { lang.set(l); }

  async function handleLoadClick() {
    try {
      const selected = await open({
        multiple: false,
        directory: false,
        title: tFor($lang, 'filebar.load.title'),
        filters: [
          { name: 'TOML', extensions: ['toml'] },
          { name: 'All files', extensions: ['*'] },
        ],
      });
      if (typeof selected === 'string') {
        await onLoad(selected);
      }
    } catch (e) {
      console.warn('File picker failed, falling back to default:', e);
      await onLoad();
    }
  }

  async function handleSaveAsClick() {
    try {
      const suggested = $configPath ?? 'config.toml';
      const selected = await save({
        title: tFor($lang, 'filebar.saveas.title'),
        defaultPath: suggested,
        filters: [
          { name: 'TOML', extensions: ['toml'] },
        ],
      });
      if (typeof selected === 'string') {
        await onSaveAs(selected);
      }
    } catch (e) {
      console.warn('Save-as dialog failed:', e);
    }
  }

  function basenameOf(p: string): string {
    return p.replace(/\\/g, '/').split('/').pop() ?? p;
  }
  function dirnameOf(p: string): string {
    const parts = p.replace(/\\/g, '/').split('/');
    parts.pop();
    return parts.join('/');
  }

  const displayPath = $derived(
    $configPath
      ? `${dirnameOf($configPath)}/${basenameOf($configPath)}`
      : tFor($lang, 'filebar.path.fallback'),
  );
  const pathTitle = $derived(
    $configPath ?? tFor($lang, 'filebar.path.tooltip.unset'),
  );
  const isSaved = $derived(!$unsavedChanges);
</script>

<header class="file-bar">
  <div class="file-actions">
    <button
      class="btn btn-outline"
      onclick={handleLoadClick}
      disabled={$isLoading}
      title={tFor($lang, 'filebar.load.title')}
    >
      {tFor($lang, 'filebar.load.label')}
    </button>
    <button
      class="btn btn-primary"
      onclick={onSave}
      disabled={$isLoading}
      title={tFor($lang, 'filebar.save.title')}
    >
      {tFor($lang, 'common.save')}
    </button>
    <button
      class="btn btn-outline"
      onclick={handleSaveAsClick}
      disabled={$isLoading}
      title={tFor($lang, 'filebar.saveas.title')}
    >
      {tFor($lang, 'filebar.saveas.label')}
    </button>
    <button
      class="btn btn-outline"
      onclick={onOpenDir}
      disabled={$isLoading}
      title={tFor($lang, 'filebar.opendir.title')}
    >
      {tFor($lang, 'filebar.opendir.label')}
    </button>
  </div>

  <div class="file-info">
    <span class="file-path" title={pathTitle}>
      📄 {displayPath}
    </span>
    <span class="status">
      <span class="badge" class:badge-success={isSaved} class:badge-warning={!isSaved}>
        {isSaved ? tFor($lang, 'common.saved') : tFor($lang, 'common.unsaved')}
      </span>
    </span>
    <div class="lang-switch" role="group" aria-label="Language">
      <button
        class="lang-btn"
        class:active={$lang === 'zh'}
        onclick={() => setLang('zh')}
        title="中文"
      >中</button>
      <button
        class="lang-btn"
        class:active={$lang === 'en'}
        onclick={() => setLang('en')}
        title="English"
      >EN</button>
    </div>
  </div>
</header>

<style>
  .file-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.5rem 1rem;
    background: var(--bg-secondary);
    border-bottom: 1px solid var(--border);
    min-height: 44px;
  }

  .file-actions { display: flex; gap: 0.4rem; flex-shrink: 0; }
  .file-info { display: flex; align-items: center; gap: 0.6rem; min-width: 0; flex: 1; justify-content: flex-end; }

  .file-path {
    font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace;
    font-size: 0.75rem;
    color: var(--text-secondary);
    background: var(--bg-tertiary);
    padding: 0.2rem 0.6rem;
    border-radius: 0.25rem;
    max-width: 380px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .status { flex-shrink: 0; }

  .lang-switch {
    display: flex;
    background: var(--bg-tertiary);
    border-radius: 0.375rem;
    overflow: hidden;
    flex-shrink: 0;
  }
  .lang-btn {
    background: transparent;
    border: none;
    color: var(--text-secondary);
    cursor: pointer;
    padding: 0.25rem 0.55rem;
    font-size: 0.75rem;
    font-weight: 500;
    transition: all 0.15s;
    font-family: inherit;
  }
  .lang-btn:hover { background: rgba(255, 255, 255, 0.05); color: var(--text-primary); }
  .lang-btn.active { background: var(--accent); color: white; }

  .btn {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.35rem 0.75rem;
    border-radius: 0.375rem;
    font-size: 0.8rem;
    cursor: pointer;
    transition: all 0.15s;
    border: 1px solid transparent;
    background: var(--bg-tertiary);
    color: var(--text-primary);
    font-family: inherit;
  }
  .btn:hover:not(:disabled) { opacity: 0.85; }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-primary { background: var(--accent); border-color: var(--accent); }
  .btn-outline { background: transparent; border-color: var(--border); }
  .btn-outline:hover:not(:disabled) { background: var(--bg-tertiary); }

  .badge {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.2rem 0.6rem;
    border-radius: 9999px;
    font-size: 0.75rem;
    font-weight: 500;
  }
  .badge-success { background: rgba(34, 197, 94, 0.15); color: var(--success); }
  .badge-warning { background: rgba(245, 158, 11, 0.15); color: var(--warning); }
</style>