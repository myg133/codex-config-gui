<script lang="ts">
  import { config } from '$stores/config';
  import type { SandboxWorkspaceWrite, ShellEnvironmentPolicy } from '$types/config';
  import { SANDBOX_MODE_OPTIONS, WEB_SEARCH_MODE_OPTIONS, type SandboxMode, type WebSearchMode, type ApprovalPolicy } from '$types/config';
  import { lang, tFor } from '$lib/i18n';

  const cfg = $derived($config);
  const sww = $derived<SandboxWorkspaceWrite>(cfg.sandbox_workspace_write ?? {});
  const sep = $derived<ShellEnvironmentPolicy>(cfg.shell_environment_policy ?? {});
  const permissionsTable = $derived<Record<string, Record<string, unknown>>>(
    cfg.permissions ?? {}
  );

  function patchSww(patch: Partial<SandboxWorkspaceWrite>) {
    const next = { ...sww, ...patch };
    // Drop empty object so it serializes as absence rather than "sandbox_workspace_write = {}".
    if (Object.keys(next).length === 0) {
      const { sandbox_workspace_write: _omit, ...rest } = cfg;
      $config = rest;
    } else {
      $config = { ...cfg, sandbox_workspace_write: next };
    }
  }
  function patchSep(patch: Partial<ShellEnvironmentPolicy>) {
    const next = { ...sep, ...patch };
    if (Object.keys(next).length === 0) {
      const { shell_environment_policy: _omit, ...rest } = cfg;
      $config = rest;
    } else {
      $config = { ...cfg, shell_environment_policy: next };
    }
  }
  function setField<K extends keyof typeof cfg>(k: K, v: (typeof cfg)[K]) {
    $config = { ...cfg, [k]: v };
  }

  function setSandboxMode(v: string) {
    setField('sandbox_mode', v ? (v as SandboxMode) : undefined);
  }
  function setWebSearch(v: string) {
    setField('web_search', v ? (v as WebSearchMode) : undefined);
  }
  function setApprovalPolicy(v: string) {
    if (v === '') setField('approval_policy', undefined);
    else if (v === '__granular__') setField('approval_policy', { granular: {} } as ApprovalPolicy);
    else setField('approval_policy', v as ApprovalPolicy);
  }

  function parseList(s: string): string[] {
    return s.split(/[\n,]/).map((x) => x.trim()).filter((x) => x.length > 0);
  }
  function serializeList(arr: string[] | undefined): string {
    return (arr ?? []).join('\n');
  }
  function parseKv(s: string): Record<string, string> {
    const out: Record<string, string> = {};
    for (const line of s.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx === -1) continue;
      const k = trimmed.slice(0, idx).trim();
      const v = trimmed.slice(idx + 1).trim();
      if (k) out[k] = v;
    }
    return out;
  }
  function serializeKv(obj: Record<string, string> | undefined): string {
    if (!obj) return '';
    return Object.entries(obj).map(([k, v]) => k + ' = ' + v).join('\n');
  }

  // ── Named permissions profile editor ─────────────────────────
  let newProfileName = $state('');
  function addProfile() {
    const name = newProfileName.trim();
    if (!name) return;
    if (Object.prototype.hasOwnProperty.call(permissionsTable, name)) {
      newProfileName = '';
      return;
    }
    setField('permissions', { ...permissionsTable, [name]: {} });
    newProfileName = '';
  }
  function removeProfile(name: string) {
    const next = { ...permissionsTable };
    delete next[name];
    setField('permissions', next);
  }
  function patchProfile(name: string, body: Record<string, unknown>) {
    setField('permissions', { ...permissionsTable, [name]: body });
  }
  function profileBodyToText(body: Record<string, unknown>): string {
    return JSON.stringify(body ?? {}, null, 2);
  }
  function profileTextToBody(text: string): Record<string, unknown> {
    try {
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch (_e) { /* fall through */ }
    return {};
  }
</script>

<div class="workspace-permissions">
  <h1>{tFor($lang, 'permissions.title')}</h1>
  <p class="page-desc">
    {tFor($lang, 'permissions.desc')}
    <a href="https://learn.chatgpt.com/docs/config-reference" target="_blank" rel="noopener noreferrer">
      {tFor($lang, 'permissions.docslink')}
    </a>
  </p>

  <!-- Sandbox & approval core -->
  <section class="form-section">
    <h2>{tFor($lang, 'permissions.section.core')}</h2>
    <div class="grid-3">
      <div class="input-group">
        <label>
          {tFor($lang, 'permissions.sandbox_mode')}
          <span class="schema-ref">§schema: sandbox_mode</span>
        </label>
        <select value={cfg.sandbox_mode ?? ''} onchange={(e) => setSandboxMode(e.currentTarget.value)} class="text-input">
          <option value="">{tFor($lang, 'common.unset')}</option>
          {#each SANDBOX_MODE_OPTIONS as opt (opt)}<option value={opt}>{opt}</option>{/each}
        </select>
      </div>
      <div class="input-group">
        <label>
          {tFor($lang, 'permissions.web_search')}
          <span class="schema-ref">§schema: web_search</span>
        </label>
        <select value={cfg.web_search ?? ''} onchange={(e) => setWebSearch(e.currentTarget.value)} class="text-input">
          <option value="">{tFor($lang, 'common.unset')}</option>
          {#each WEB_SEARCH_MODE_OPTIONS as opt (opt)}<option value={opt}>{opt}</option>{/each}
        </select>
      </div>
      <div class="input-group">
        <label>
          {tFor($lang, 'permissions.approval_policy')}
          <span class="schema-ref">§schema: approval_policy</span>
        </label>
        <select
          value={typeof cfg.approval_policy === 'string' ? cfg.approval_policy : cfg.approval_policy ? '__granular__' : ''}
          onchange={(e) => setApprovalPolicy(e.currentTarget.value)}
          class="text-input"
        >
          <option value="">{tFor($lang, 'common.unset')}</option>
          <option value="untrusted">untrusted</option>
          <option value="on-request">on-request</option>
          <option value="never">never</option>
          <option value="__granular__">{tFor($lang, 'permissions.approval.granular')}</option>
        </select>
      </div>
    </div>
    <div class="input-group">
      <label>
        {tFor($lang, 'permissions.default_permissions')}
        <span class="schema-ref">§schema: default_permissions</span>
      </label>
      <input type="text" placeholder=":readonly" value={cfg.default_permissions ?? ''}
        oninput={(e) => setField('default_permissions', e.currentTarget.value || undefined)}
        class="text-input" />
    </div>
  </section>

  <!-- sandbox_workspace_write -->
  <section class="form-section">
    <h2>{tFor($lang, 'permissions.section.sww')}</h2>
    <p class="section-desc">{tFor($lang, 'permissions.sww.desc')}</p>
    <div class="grid-3 toggles">
      <label class="check">
        <input type="checkbox" checked={!!sww.network_access}
          onchange={(e) => patchSww({ network_access: e.currentTarget.checked || undefined })} />
        {tFor($lang, 'permissions.sww.network')}
        <span class="schema-ref">§schema: sandbox_workspace_write.network_access</span>
      </label>
      <label class="check">
        <input type="checkbox" checked={!!sww.exclude_slash_tmp}
          onchange={(e) => patchSww({ exclude_slash_tmp: e.currentTarget.checked || undefined })} />
        {tFor($lang, 'permissions.sww.exclude_slash_tmp')}
        <span class="schema-ref">§schema: sandbox_workspace_write.exclude_slash_tmp</span>
      </label>
      <label class="check">
        <input type="checkbox" checked={!!sww.exclude_tmpdir_env_var}
          onchange={(e) => patchSww({ exclude_tmpdir_env_var: e.currentTarget.checked || undefined })} />
        {tFor($lang, 'permissions.sww.exclude_tmpdir_env_var')}
        <span class="schema-ref">§schema: sandbox_workspace_write.exclude_tmpdir_env_var</span>
      </label>
    </div>
    <div class="input-group">
      <label>
        {tFor($lang, 'permissions.sww.writable_roots')}
        <span class="schema-ref">§schema: sandbox_workspace_write.writable_roots</span>
      </label>
      <textarea rows="4" placeholder={tFor($lang, 'permissions.sww.writable_roots.hint')}
        value={serializeList(sww.writable_roots)}
        oninput={(e) => patchSww({ writable_roots: parseList(e.currentTarget.value) })}
        class="text-input"></textarea>
    </div>
  </section>

  <!-- shell_environment_policy -->
  <section class="form-section">
    <h2>{tFor($lang, 'permissions.section.sep')}</h2>
    <p class="section-desc">{tFor($lang, 'permissions.sep.desc')}</p>
    <div class="grid-2">
      <div class="input-group">
        <label>
          {tFor($lang, 'permissions.sep.inherit')}
          <span class="schema-ref">§schema: shell_environment_policy.inherit</span>
        </label>
        <select value={sep.inherit ?? ''}
          onchange={(e) => patchSep({ inherit: e.currentTarget.value || undefined })}
          class="text-input">
          <option value="">{tFor($lang, 'common.unset')}</option>
          <option value="all">all</option>
          <option value="core">core</option>
          <option value="none">none</option>
        </select>
      </div>
      <div class="input-group toggles">
        <label class="check">
          <input type="checkbox" checked={!!sep.ignore_default_excludes}
            onchange={(e) => patchSep({ ignore_default_excludes: e.currentTarget.checked || undefined })} />
          {tFor($lang, 'permissions.sep.ignore_default_excludes')}
          <span class="schema-ref">§schema: shell_environment_policy.ignore_default_excludes</span>
        </label>
        <label class="check">
          <input type="checkbox" checked={!!sep.experimental_use_profile}
            onchange={(e) => patchSep({ experimental_use_profile: e.currentTarget.checked || undefined })} />
          {tFor($lang, 'permissions.sep.experimental_use_profile')}
          <span class="schema-ref">§schema: shell_environment_policy.experimental_use_profile</span>
        </label>
      </div>
      <div class="input-group full">
        <label>
          {tFor($lang, 'permissions.sep.exclude')}
          <span class="schema-ref">§schema: shell_environment_policy.exclude</span>
        </label>
        <textarea rows="3" placeholder={tFor($lang, 'permissions.sep.regex.hint')}
          value={serializeList(sep.exclude)}
          oninput={(e) => patchSep({ exclude: parseList(e.currentTarget.value) })}
          class="text-input"></textarea>
      </div>
      <div class="input-group full">
        <label>
          {tFor($lang, 'permissions.sep.include_only')}
          <span class="schema-ref">§schema: shell_environment_policy.include_only</span>
        </label>
        <textarea rows="3" placeholder={tFor($lang, 'permissions.sep.regex.hint')}
          value={serializeList(sep.include_only)}
          oninput={(e) => patchSep({ include_only: parseList(e.currentTarget.value) })}
          class="text-input"></textarea>
      </div>
      <div class="input-group full">
        <label>
          {tFor($lang, 'permissions.sep.set')}
          <span class="schema-ref">§schema: shell_environment_policy.set</span>
        </label>
        <textarea rows="3" placeholder="KEY=value (one per line)"
          value={serializeKv(sep.set)}
          oninput={(e) => patchSep({ set: parseKv(e.currentTarget.value) })}
          class="text-input"></textarea>
      </div>
    </div>
  </section>

  <!-- named permission profiles -->
  <section class="form-section">
    <h2>{tFor($lang, 'permissions.section.profiles')}</h2>
    <p class="section-desc">{tFor($lang, 'permissions.profiles.desc')}</p>

    <div class="profile-add-row">
      <input type="text" placeholder={tFor($lang, 'permissions.profiles.name.hint')}
        bind:value={newProfileName}
        onkeydown={(e) => { if (e.key === 'Enter') addProfile(); }}
        class="text-input profile-name-input" />
      <button class="btn btn-primary" onclick={addProfile}>+ {tFor($lang, 'permissions.profiles.add')}</button>
    </div>

    {#if Object.keys(permissionsTable).length === 0}
      <div class="empty-state">
        <p>{tFor($lang, 'permissions.profiles.empty')}</p>
      </div>
    {:else}
      <ul class="profile-list">
        {#each Object.entries(permissionsTable) as [name, body] (name)}
          <li class="profile-card">
            <div class="profile-header">
              <code class="profile-name">{name}</code>
              <button class="btn btn-outline btn-danger" onclick={() => removeProfile(name)}>
                {tFor($lang, 'permissions.profiles.remove')}
              </button>
            </div>
            <p class="hint">{tFor($lang, 'permissions.profiles.body.hint')}</p>
            <textarea rows="6" class="text-input profile-body"
              value={profileBodyToText(body)}
              oninput={(e) => patchProfile(name, profileTextToBody(e.currentTarget.value))}></textarea>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
</div>

<style>
  .workspace-permissions { max-width: 920px; }
  .workspace-permissions h1 { font-size: 1.5rem; margin-bottom: 0.5rem; }
  .page-desc { color: var(--text-secondary); margin-bottom: 1rem; font-size: 0.875rem; line-height: 1.6; }
  .page-desc a { color: var(--accent); }

  .form-section { margin-bottom: 1.5rem; background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 0.5rem; padding: 1rem 1.25rem; }
  .form-section h2 { font-size: 1rem; margin-bottom: 0.25rem; }
  .section-desc { color: var(--text-secondary); font-size: 0.8rem; margin-bottom: 0.85rem; line-height: 1.5; }

  .grid-2, .grid-3 { display: grid; gap: 0.85rem; margin-bottom: 0.5rem; }
  .grid-2 { grid-template-columns: 1fr 1fr; }
  .grid-3 { grid-template-columns: 1fr 1fr 1fr; }
  .input-group { display: flex; flex-direction: column; gap: 0.3rem; }
  .input-group.full { grid-column: 1 / -1; }
  .input-group label { font-size: 0.8rem; color: var(--text-primary); display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; }
  .schema-ref {
    font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace;
    font-size: 0.6rem; color: var(--accent); background: var(--bg-tertiary);
    padding: 0.05rem 0.3rem; border-radius: 0.2rem;
  }
  .text-input {
    font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace;
    font-size: 0.8rem;
    background: var(--bg-tertiary); color: var(--text-primary);
    border: 1px solid var(--border); border-radius: 0.35rem;
    padding: 0.45rem 0.6rem; resize: vertical;
  }
  .text-input:focus { outline: none; border-color: var(--accent); }

  .toggles { display: flex; gap: 1.5rem; align-items: center; flex-wrap: wrap; padding-top: 0.25rem; }
  .check { display: inline-flex; align-items: center; gap: 0.4rem; font-size: 0.8rem; color: var(--text-primary); cursor: pointer; }
  .check input { accent-color: var(--accent); }

  .profile-add-row { display: flex; gap: 0.5rem; align-items: stretch; margin-bottom: 0.85rem; }
  .profile-name-input { flex: 1; }

  .profile-list { display: flex; flex-direction: column; gap: 0.75rem; list-style: none; padding: 0; }
  .profile-card { background: var(--bg-tertiary); border: 1px solid var(--border); border-radius: 0.4rem; padding: 0.75rem 1rem; }
  .profile-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem; gap: 0.5rem; }
  .profile-name { font-size: 0.95rem; font-weight: 600; color: var(--accent); }
  .profile-body { width: 100%; }

  .empty-state { text-align: center; padding: 1.5rem 1rem; background: var(--bg-tertiary); border: 1px dashed var(--border); border-radius: 0.5rem; }
  .empty-state p { margin: 0.2rem 0; }

  .btn { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.4rem 0.85rem; border-radius: 0.375rem; font-size: 0.8rem; cursor: pointer; transition: all 0.15s; border: 1px solid transparent; background: var(--bg-tertiary); color: var(--text-primary); font-family: inherit; }
  .btn:hover:not(:disabled) { opacity: 0.85; }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-primary { background: var(--accent); border-color: var(--accent); }
  .btn-outline { background: transparent; border-color: var(--border); }
  .btn-outline:hover:not(:disabled) { background: var(--bg-tertiary); }
  .btn-danger { color: var(--error); border-color: var(--border); }
  .btn-danger:hover:not(:disabled) { background: rgba(239, 68, 68, 0.1); border-color: var(--error); }

  .hint { color: var(--text-secondary); font-size: 0.78rem; margin-bottom: 0.4rem; }
</style>
