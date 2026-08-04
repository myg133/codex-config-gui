<script lang="ts">
  import { config } from '$stores/config';
  import type { ModelProviderInfo, ConfigProfile } from '$types/config';
  import { generateId } from '$lib/utils';
  import { lang, tFor } from '$lib/i18n';
  import { providerModels } from '$stores/config';

  const providers = $derived(Object.entries($config.model_providers ?? {}));

  function blankProvider(): ModelProviderInfo {
    return { name: '', base_url: '', env_key: '', env_key_instructions: '', experimental_bearer_token: '', http_headers: {}, env_http_headers: {}, query_params: {} };
  }

  function addProvider() {
    const id = `provider_${generateId()}`;
    $config = { ...$config, model_providers: { ...$config.model_providers, [id]: blankProvider() } };
  }
  function updateProvider(id: string, patch: Partial<ModelProviderInfo>) {
    const existing = $config.model_providers[id] ?? blankProvider();
    $config = { ...$config, model_providers: { ...$config.model_providers, [id]: { ...existing, ...patch } } };
  }
  function removeProvider(id: string) {
    const next = { ...$config.model_providers };
    delete next[id];
    $config = { ...$config, model_providers: next };
    if ($config.model_provider === id) $config = { ...$config, model_provider: '' };
  }

  let editingProviderId = $state(null);
  let renameProviderDraft = $state('');
  let renameProviderError = $state<string | null>(null);

  function startRenameProvider(id) {
    editingProviderId = id;
    renameProviderDraft = id;
    renameProviderError = null;
  }
  function cancelRenameProvider() {
    editingProviderId = null;
    renameProviderDraft = '';
    renameProviderError = null;
  }
  function commitRenameProvider() {
    const oldId = editingProviderId;
    if (!oldId) return;
    const newId = renameProviderDraft.trim();
    if (newId === '') { renameProviderError = tFor($lang, 'rename.empty'); return; }
    if (newId === oldId) { cancelRenameProvider(); return; }
    const existing = $config.model_providers ?? {};
    if (Object.prototype.hasOwnProperty.call(existing, newId)) {
      renameProviderError = tFor($lang, 'rename.duplicate');
      return;
    }
    if (!/^[A-Za-z0-9_.-]+$/.test(newId)) {
      renameProviderError = 'only A-Z, a-z, 0-9, _, -, . allowed';
      return;
    }
    const nextProviders = {};
    for (const [k, v] of Object.entries(existing)) {
      nextProviders[k === oldId ? newId : k] = v;
    }
    let nextConfig = { ...$config, model_providers: nextProviders };
    if (nextConfig.model_provider === oldId) {
      nextConfig = { ...nextConfig, model_provider: newId };
    }
    if (nextConfig.profiles) {
      let dirty = false;
      const nextProfiles = {};
      for (const [pk, pv] of Object.entries(nextConfig.profiles)) {
        const np = pv.model_provider === oldId ? { ...pv, model_provider: newId } : pv;
        nextProfiles[pk] = np;
        if (np !== pv) dirty = true;
      }
      if (dirty) nextConfig = { ...nextConfig, profiles: nextProfiles };
    }
    $config = nextConfig;
    cancelRenameProvider();
  }
  function renameProviderKeydown(e) {
    if (e.key === 'Enter') { e.preventDefault(); commitRenameProvider(); }
    else if (e.key === 'Escape') { e.preventDefault(); cancelRenameProvider(); }
  }

  type MapField = 'http_headers' | 'env_http_headers' | 'query_params';
  const mapFieldLabels: Record<MapField, { key: string; hint: string }> = {
    http_headers:    { key: 'models.headers.http',     hint: 'models.headers.http' },
    env_http_headers:{ key: 'models.headers.env_http', hint: 'models.headers.env_http' },
    query_params:     { key: 'models.headers.query',    hint: 'models.headers.query' },
  };

  function addMapEntry(id: string, field: MapField) {
    const m = { ...($config.model_providers[id]?.[field] ?? {}) };
    m[''] = '';
    updateProvider(id, { [field]: m } as Partial<ModelProviderInfo>);
  }
  function updateMapEntry(id: string, field: MapField, key: string, value: string) {
    const m = { ...($config.model_providers[id]?.[field] ?? {}) };
    if (key !== '') m[key] = value;
    else m[Object.keys(m)[0]] = value;
    updateProvider(id, { [field]: m } as Partial<ModelProviderInfo>);
  }
  function removeMapEntry(id: string, field: MapField, key: string) {
    const m = { ...($config.model_providers[id]?.[field] ?? {}) };
    delete m[key];
    updateProvider(id, { [field]: m } as Partial<ModelProviderInfo>);
  }


  // UI-only: which provider cards have their cached model list expanded.
  let fetchExpanded = $state<Record<string, boolean>>({});
</script>

<div class="provider-editor">
  <div class="page-header">
    <h1>{tFor($lang, 'models.title')}</h1>
    <button class="btn btn-primary" onclick={addProvider}>➕ {tFor($lang, 'common.add')}</button>
  </div>

  <p class="page-desc">
    <code>{tFor($lang, 'models.desc')}</code>{tFor($lang, 'models.desc2')}<code>config.toml</code>{tFor($lang, 'models.desc3')}<code>{tFor($lang, 'models.desc4')}</code>{tFor($lang, 'models.desc5')}<strong>{tFor($lang, 'config.title')}</strong>{tFor($lang, 'models.desc6')}
  </p>

  {#if providers.length === 0}
    <div class="empty-state">
      <p>{tFor($lang, 'models.empty')}</p>
      <p class="muted">{tFor($lang, 'models.empty2')}<strong>{tFor($lang, 'models.empty3')}</strong>{tFor($lang, 'models.empty4')}</p>
    </div>
  {:else}
    <div class="provider-list">
      {#each providers as [id, p] (id)}
        {@const isActive = $config.model_provider === id}
        <div class="provider-card" class:active={isActive}>
          <div class="card-header">
            <div class="title-row">
              {#if editingProviderId === id}
                <input
                  class="rename-input"
                  type="text"
                  aria-label="rename provider"
                  bind:value={renameProviderDraft}
                  onkeydown={renameProviderKeydown}
                  onblur={commitRenameProvider}
                  data-autofocus
                />
                {#if renameProviderError}<span class="rename-error">{renameProviderError}</span>{/if}
              {:else}
                <button
                  class="provider-id provider-id-btn"
                  type="button"
                  title={tFor($lang, 'rename.title')}
                  onclick={() => startRenameProvider(id)}
                >{id}</button>
                {#if isActive}<span class="badge-active">● {tFor($lang, 'common.loaded')}</span>{/if}
                <button class="btn-icon" title={tFor($lang, 'rename.title')} onclick={() => startRenameProvider(id)}>✎</button>
              {/if}
            </div>
            <button class="btn-icon danger" onclick={() => removeProvider(id)}>✕</button>
          </div>

          <div class="section-label">{tFor($lang, 'models.section.identity')}</div>
          <div class="form-grid">
            <div class="input-group">
              <label for="name-{id}">name <span class="schema-ref">§schema</span></label>
              <input id="name-{id}" type="text" placeholder={tFor($lang, 'models.placeholder.name')}
                value={p.name}
                oninput={(e) => updateProvider(id, { name: e.currentTarget.value })}
                class="text-input" />
            </div>
            <div class="input-group">
              <label for="wire-{id}">wire_api <span class="schema-ref">§schema</span></label>
              <select id="wire-{id}" value={p.wire_api ?? ''}
                onchange={(e) => updateProvider(id, { wire_api: e.currentTarget.value ? 'responses' : undefined })}
                class="text-input">
                <option value="">{tFor($lang, 'common.unset')}</option>
                <option value="responses">{tFor($lang, 'models.wireapi.responses')}</option>
              </select>
            </div>
          </div>

          <div class="section-label">{tFor($lang, 'models.section.connection')}</div>
          <div class="form-grid">
            <div class="input-group">
              <label for="base-{id}">base_url <span class="schema-ref">§schema</span></label>
              <input id="base-{id}" type="text" placeholder={tFor($lang, 'models.placeholder.base')}
                value={p.base_url}
                oninput={(e) => updateProvider(id, { base_url: e.currentTarget.value })}
                class="text-input" />
            </div>
            <div class="input-group">
              <label for="envkey-{id}">env_key <span class="schema-ref">§schema</span></label>
              <input id="envkey-{id}" type="text" placeholder={tFor($lang, 'models.placeholder.envkey')}
                value={p.env_key}
                oninput={(e) => updateProvider(id, { env_key: e.currentTarget.value })}
                class="text-input" />
            </div>
            <div class="input-group full-width">
              <label for="envkeyinstr-{id}">env_key_instructions <span class="schema-ref">§schema</span></label>
              <input id="envkeyinstr-{id}" type="text" placeholder={tFor($lang, 'models.placeholder.envinstr')}
                value={p.env_key_instructions}
                oninput={(e) => updateProvider(id, { env_key_instructions: e.currentTarget.value })}
                class="text-input" />
            </div>
            <div class="input-group full-width">
              <label for="bearer-{id}">experimental_bearer_token <span class="schema-ref">§schema</span></label>
              <input id="bearer-{id}" type="text" placeholder={tFor($lang, 'models.placeholder.bearer')}
                value={p.experimental_bearer_token}
                oninput={(e) => updateProvider(id, { experimental_bearer_token: e.currentTarget.value })}
                class="text-input" />
            </div>
          </div>

          <div class="section-label">{tFor($lang, 'models.section.toggles')}</div>
          <div class="form-grid">
            <label class="check"><input type="checkbox"
              checked={p.requires_openai_auth ?? false}
              onchange={(e) => updateProvider(id, { requires_openai_auth: e.currentTarget.checked })} />{tFor($lang, 'models.toggle.requires')}</label>
            <label class="check"><input type="checkbox"
              checked={p.supports_standalone_web_search ?? false}
              onchange={(e) => updateProvider(id, { supports_standalone_web_search: e.currentTarget.checked })} />{tFor($lang, 'models.toggle.websearch')}</label>
            <label class="check"><input type="checkbox"
              checked={p.supports_websockets ?? false}
              onchange={(e) => updateProvider(id, { supports_websockets: e.currentTarget.checked })} />{tFor($lang, 'models.toggle.websockets')}</label>
          </div>

          <div class="section-label">📥 {tFor($lang, 'models.section.models') || 'Models'}</div>
            {#if $providerModels[id]}
              <div class="models-summary">
                <span class="muted">
                  <strong>{$providerModels[id].models.length}</strong> {tFor($lang, 'models.fetch.count')} ·
                  <span class="schema-ref">{tFor($lang, 'models.fetch.source')} {$providerModels[id].source_url}</span> ·
                  {tFor($lang, 'models.fetch.when')} {new Date($providerModels[id].fetched_at).toLocaleString()}
                </span>
                {#if $providerModels[id].warning}
                  <div class="hint warn">⚠️ {$providerModels[id].warning}</div>
                {/if}
                {#if fetchExpanded[id]}
                  <button type="button" class="btn-link"
                    onclick={() => fetchExpanded = { ...fetchExpanded, [id]: !fetchExpanded[id] }}>
                    ▾ {tFor($lang, 'common.refresh')}
                  </button>
                  <ul class="models-list">
                    {#each $providerModels[id].models as m (m)}
                      <li><code>{m}</code></li>
                    {/each}
                  </ul>
                {:else}
                  <button type="button" class="btn-link"
                    onclick={() => fetchExpanded = { ...fetchExpanded, [id]: true }}>
                    ▸ {tFor($lang, 'models.fetch.count')}
                  </button>
                {/if}
              </div>
            {:else}
              <p class="hint">{tFor($lang, 'models.fetch.never_hint') || tFor($lang, 'models.fetch.never')}</p>
            {/if}

            <div class="section-label">{tFor($lang, 'models.section.numeric')}</div>
          <div class="form-grid">
            <div class="input-group">
              <label for="reqret-{id}">request_max_retries</label>
              <input id="reqret-{id}" type="number" min="0"
                value={p.request_max_retries ?? ''}
                oninput={(e) => updateProvider(id, { request_max_retries: e.currentTarget.value === '' ? undefined : Number(e.currentTarget.value) })}
                class="text-input" />
            </div>
            <div class="input-group">
              <label for="strret-{id}">stream_max_retries</label>
              <input id="strret-{id}" type="number" min="0"
                value={p.stream_max_retries ?? ''}
                oninput={(e) => updateProvider(id, { stream_max_retries: e.currentTarget.value === '' ? undefined : Number(e.currentTarget.value) })}
                class="text-input" />
            </div>
            <div class="input-group">
              <label for="stidle-{id}">stream_idle_timeout_ms</label>
              <input id="stidle-{id}" type="number" min="0"
                value={p.stream_idle_timeout_ms ?? ''}
                oninput={(e) => updateProvider(id, { stream_idle_timeout_ms: e.currentTarget.value === '' ? undefined : Number(e.currentTarget.value) })}
                class="text-input" />
            </div>
            <div class="input-group">
              <label for="wstime-{id}">websocket_connect_timeout_ms</label>
              <input id="wstime-{id}" type="number" min="0"
                value={p.websocket_connect_timeout_ms ?? ''}
                oninput={(e) => updateProvider(id, { websocket_connect_timeout_ms: e.currentTarget.value === '' ? undefined : Number(e.currentTarget.value) })}
                class="text-input" />
            </div>
          </div>

          <div class="section-label">{tFor($lang, 'models.section.headers')}</div>
          {#each Object.entries(mapFieldLabels) as [field, labels] (field)}
            {@const entries = Object.entries(p[field as MapField] ?? {})}
            <div class="sub-label"><code>{field}</code> <span class="schema-ref">§schema</span></div>
            <div class="map-list">
              {#each entries as [k, v], idx (k + '_' + idx)}
                <div class="map-row">
                  <input type="text" placeholder="key" value={k}
                    oninput={(e) => {
                      const newKey = e.currentTarget.value;
                      if (newKey === k) return;
                      const m = { ...p[field as MapField] };
                      delete m[k];
                      m[newKey] = v;
                      updateProvider(id, { [field]: m } as Partial<ModelProviderInfo>);
                    }}
                    class="text-input key-input" />
                  <input type="text" placeholder="value" value={v}
                    oninput={(e) => updateMapEntry(id, field as MapField, k, e.currentTarget.value)}
                    class="text-input val-input" />
                  <button class="btn-icon danger" onclick={() => removeMapEntry(id, field as MapField, k)}>✕</button>
                </div>
              {/each}
              <button class="btn btn-small" onclick={() => addMapEntry(id, field as MapField)}>➕ {tFor($lang, 'common.add')}</button>
            </div>
          {/each}
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .provider-editor { max-width: 900px; }
  .page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem; }
  .page-header h1 { font-size: 1.5rem; }
  .page-desc { font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 1.5rem; }
  .page-desc code { font-size: 0.85em; }
  .empty-state { text-align: center; padding: 2rem 1rem; background: var(--bg-secondary); border: 1px dashed var(--border); border-radius: 0.5rem; }
  .muted { color: var(--text-secondary); font-size: 0.85rem; }
  .provider-list { display: flex; flex-direction: column; gap: 1rem; }
  .provider-card { background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 0.5rem; padding: 1rem 1.25rem; }
  .provider-card.active { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent) inset; }
  .card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem; }
  .title-row { display: flex; align-items: center; gap: 0.5rem; }
  .provider-id { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.85rem; color: var(--accent); background: var(--bg-tertiary); padding: 0.15rem 0.5rem; border-radius: 0.25rem; }
  .badge-active { font-size: 0.65rem; color: var(--success); background: rgba(34, 197, 94, 0.15); padding: 0.1rem 0.4rem; border-radius: 9999px; text-transform: uppercase; }
  .section-label { font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin: 0.75rem 0 0.4rem; }
  .sub-label { font-size: 0.7rem; color: var(--text-secondary); margin: 0.5rem 0 0.25rem; }
  .sub-label code { color: var(--accent); }
  .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem 0.8rem; }
  .input-group { display: flex; flex-direction: column; gap: 0.25rem; }
  .input-group.full-width { grid-column: 1 / -1; }
  .input-group label { font-size: 0.7rem; color: var(--text-secondary); display: flex; align-items: baseline; gap: 0.4rem; }
  .schema-ref { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.65rem; color: var(--accent); background: var(--bg-tertiary); padding: 0.05rem 0.3rem; border-radius: 0.2rem; }
  .text-input { width: 100%; padding: 0.5rem 0.65rem; background: var(--bg-tertiary); border: 1px solid var(--border); border-radius: 0.35rem; color: var(--text-primary); font-size: 0.85rem; font-family: inherit; }
  select.text-input { cursor: pointer; }
  .text-input:focus { outline: none; border-color: var(--accent); }
  .text-input::placeholder { color: var(--text-secondary); opacity: 0.6; }
  .check { display: flex; align-items: center; gap: 0.4rem; font-size: 0.8rem; color: var(--text-secondary); cursor: pointer; }
  .check input { accent-color: var(--accent); }
  .map-list { display: flex; flex-direction: column; gap: 0.4rem; margin-bottom: 0.5rem; }
  .map-row { display: grid; grid-template-columns: 1fr 2fr auto; gap: 0.4rem; align-items: center; }
  .key-input { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; }
  .btn { padding: 0.35rem 0.75rem; border-radius: 0.35rem; font-size: 0.8rem; cursor: pointer; border: 1px solid transparent; background: var(--bg-tertiary); color: var(--text-primary); font-family: inherit; }
  .btn-primary { background: var(--accent); border-color: var(--accent); }
  .btn-small { padding: 0.3rem 0.6rem; font-size: 0.75rem; }
  .btn-icon { background: none; border: none; color: var(--text-secondary); cursor: pointer; padding: 0.3rem 0.5rem; border-radius: 0.25rem; font-size: 0.9rem; }
  .btn-icon.danger:hover { color: var(--error); background: var(--bg-tertiary); }
  .provider-id-btn { border: 1px dashed transparent; cursor: text; font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.85rem; color: var(--accent); background: var(--bg-tertiary); padding: 0.15rem 0.5rem; border-radius: 0.25rem; }
  .provider-id-btn:hover { border-color: var(--border); }
  .rename-input { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.85rem; color: var(--accent); background: var(--bg-tertiary); border: 1px solid var(--accent); border-radius: 0.25rem; padding: 0.15rem 0.5rem; min-width: 8rem; outline: none; }
  .rename-error { color: var(--error); font-size: 0.7rem; margin-left: 0.5rem; }
  .models-summary { display: flex; flex-direction: column; gap: 0.25rem; margin: 0.4rem 0 0.5rem; padding: 0.5rem 0.7rem; background: var(--bg-tertiary); border: 1px solid var(--border); border-radius: 0.35rem; font-size: 0.75rem; }
  .models-list { max-height: 12rem; overflow: auto; background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 0.3rem; padding: 0.35rem 0.7rem; margin: 0.3rem 0 0; font-size: 0.75rem; }
  .models-list li { padding: 0.1rem 0; }
  .models-list code { color: var(--accent); }
  .btn-link { background: none; border: none; color: var(--accent); cursor: pointer; font-size: 0.7rem; padding: 0; text-align: left; }
  .btn-link:hover { text-decoration: underline; }
  .hint.warn { color: var(--accent); }
</style>