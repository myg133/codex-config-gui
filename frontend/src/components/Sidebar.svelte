<script lang="ts">
  import { lang, tFor } from '$lib/i18n';

  let { activeTab, onTabChange }: {
    activeTab: string;
    onTabChange: (tab: string) => void;
  } = $props();

  const tabs = [
    { id: 'overview', labelKey: 'nav.overview', descKey: 'nav.overview.desc', icon: '📋' },
    { id: 'config',   labelKey: 'nav.config',   descKey: 'nav.config.desc',   icon: '⚙️' },
    { id: 'model',    labelKey: 'nav.model',    descKey: 'nav.model.desc',    icon: '🧠' },
    { id: 'profile',  labelKey: 'nav.profile',  descKey: 'nav.profile.desc',  icon: '👤' },
    { id: 'mcp',       labelKey: 'nav.mcp',       descKey: 'nav.mcp.desc',       icon: '🔌' },
    { id: 'permissions', labelKey: 'nav.permissions', descKey: 'nav.permissions.desc', icon: '🔒' },
  ];
</script>

<nav class="sidebar" aria-label="Main navigation">
  <div class="logo">
    <span class="logo-icon">⚡</span>
    <span class="logo-text">{tFor($lang, 'sidebar.logo')}</span>
  </div>

  <ul class="nav-list">
    {#each tabs as tab (tab.id)}
      <li>
        <button
          class="nav-btn"
          class:active={activeTab === tab.id}
          onclick={() => onTabChange(tab.id)}
          title={tFor($lang, tab.descKey)}
          aria-current={activeTab === tab.id ? 'page' : undefined}
        >
          <span class="nav-icon">{tab.icon}</span>
          <span class="nav-label">{tFor($lang, tab.labelKey)}</span>
        </button>
      </li>
    {/each}
  </ul>

  <div class="sidebar-footer">
    <a
      href="https://learn.chatgpt.com/docs/config-schema.json"
      target="_blank"
      rel="noopener noreferrer"
      class="docs-link"
      title={tFor($lang, 'sidebar.footer.schema')}
    >
      {tFor($lang, 'sidebar.footer.schema')}
    </a>
    <a
      href="https://learn.chatgpt.com/docs/config-file/config-reference"
      target="_blank"
      rel="noopener noreferrer"
      class="docs-link"
      title={tFor($lang, 'sidebar.footer.reference')}
    >
      {tFor($lang, 'sidebar.footer.reference')}
    </a>
  </div>
</nav>

<style>
  .sidebar {
    width: 220px;
    background: var(--bg-secondary);
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    overflow: hidden;
    min-width: 0;
  }
  .logo { display: flex; align-items: center; gap: 0.75rem; padding: 1.25rem 1rem; border-bottom: 1px solid var(--border); }
  .logo-icon { font-size: 1.5rem; }
  .logo-text { font-size: 1.1rem; font-weight: 600; color: var(--text-primary); }
  .nav-list { list-style: none; padding: 0.75rem 0; flex: 1; overflow-x: hidden; overflow-y: auto; min-width: 0; }
  .nav-btn {
    display: flex; align-items: center; gap: 0.75rem; width: 100%;
    padding: 0.65rem 1rem; background: none; border: none;
    border-radius: 0.5rem; margin: 0.125rem 0.5rem;
    color: var(--text-secondary); cursor: pointer; font-size: 0.875rem;
    text-align: left; transition: all 0.15s; font-family: inherit;
  }
  .nav-btn:hover { background: var(--bg-tertiary); color: var(--text-primary); }
  .nav-btn.active { background: var(--accent); color: white; }
  .nav-icon { font-size: 1.1rem; width: 1.5rem; text-align: center; }
  .nav-label { flex: 1; }
  .sidebar-footer { padding: 0.75rem; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 0.25rem; }
  .docs-link {
    display: block; text-align: center; padding: 0.4rem;
    color: var(--text-secondary); text-decoration: none;
    font-size: 0.8rem; border-radius: 0.375rem; transition: all 0.15s;
  }
  .docs-link:hover { background: var(--bg-tertiary); color: var(--text-primary); }
</style>