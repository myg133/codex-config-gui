<script lang="ts">
  import { config } from '$stores/config';
  import type { ConfigProfile } from '$types/config';
  import {
    PERSONALITY_OPTIONS,
    VERBOSITY_OPTIONS,
    REASONING_SUMMARY_OPTIONS,
    SANDBOX_MODE_OPTIONS,
    WEB_SEARCH_MODE_OPTIONS,
  } from '$types/config';
  import { generateId } from '$lib/utils';
  import { lang, tFor } from '$lib/i18n';
  import { providerModels, fetchingModelsProvider } from '$stores/config';
  import { refreshProviderModels } from '$lib/tauri-api';
  import { configToJson } from '$lib/utils';

  const profiles = $derived(Object.entries($config.profiles ?? {}));
  const providerIds = $derived(Object.keys($config.model_providers ?? {}));

  function blankProfile(): ConfigProfile {
    return {
      model: '', model_provider: '', instructions: '', developer_instructions: '',
      personality: '', service_tier: '', model_reasoning_effort: '',
      model_reasoning_summary: '', model_verbosity: '', chatgpt_base_url: '', openai_base_url: '',
    };
  }
  function addProfile() {
    const id = `profile_${generateId()}`;
    $config = { ...$config, profiles: { ...$config.profiles, [id]: blankProfile() } };
  }
  function updateProfile(id: string, patch: Partial<ConfigProfile>) {
    const existing = $config.profiles[id] ?? blankProfile();
    $config = { ...$config, profiles: { ...$config.profiles, [id]: { ...existing, ...patch } } };
  }
  function removeProfile(id: string) {
    const next = { ...$config.profiles };
    delete next[id];
    $config = { ...$config, profiles: next };
    if ($config.profile === id) $config = { ...$config, profile: '' };
  }
  let editingProfileId = $state(null);
  let renameProfileDraft = $state('');
  let renameProfileError = $state<string | null>(null);

  function startRenameProfile(id) {
    editingProfileId = id;
    renameProfileDraft = id;
    renameProfileError = null;
  }
  function cancelRenameProfile() {
    editingProfileId = null;
    renameProfileDraft = '';
    renameProfileError = null;
  }
  function commitRenameProfile() {
    const oldId = editingProfileId;
    if (!oldId) return;
    const newId = renameProfileDraft.trim();
    if (newId === '') { renameProfileError = tFor($lang, 'rename.empty'); return; }
    if (newId === oldId) { cancelRenameProfile(); return; }
    const existing = $config.profiles ?? {};
    if (Object.prototype.hasOwnProperty.call(existing, newId)) {
      renameProfileError = tFor($lang, 'rename.duplicate');
      return;
    }
    if (!/^[A-Za-z0-9_.-]+$/.test(newId)) {
      renameProfileError = 'only A-Z, a-z, 0-9, _, -, . allowed';
      return;
    }
    const nextProfiles = {};
    for (const [k, v] of Object.entries(existing)) {
      nextProfiles[k === oldId ? newId : k] = v;
    }
    let nextConfig = { ...$config, profiles: nextProfiles };
    if (nextConfig.profile === oldId) {
      nextConfig = { ...nextConfig, profile: newId };
    }
    $config = nextConfig;
    cancelRenameProfile();
  }
  function renameProfileKeydown(e) {
    if (e.key === 'Enter') { e.preventDefault(); commitRenameProfile(); }
    else if (e.key === 'Escape') { e.preventDefault(); cancelRenameProfile(); }
  }

  function fetchedModelsFor(pid) {
    if (!pid) return [];
    return $providerModels[pid]?.models ?? [];
  }

  let profileFetchError = $state<Record<string, string>>({});

  async function refreshProfileModels(profileId: string, pid: string) {
    if (!pid) return;
    profileFetchError = { ...profileFetchError, [profileId]: '' };
    const err = await refreshProviderModels(pid, configToJson($config));
    if (err) {
      profileFetchError = { ...profileFetchError, [profileId]: err };
    } else {
      const copy = { ...profileFetchError };
      delete copy[profileId];
      profileFetchError = copy;
    }
  }
</script>

<div class="profile-editor">
  <div class="page-header">
    <h1>{tFor($lang, 'overlay.title')}</h1>
    <button class="btn btn-primary" onclick={addProfile}>➕ {tFor($lang, 'common.add')}</button>
  </div>

  <p class="page-desc">
    <code>{tFor($lang, 'overlay.desc')}</code>{tFor($lang, 'overlay.desc2')}<code>{tFor($lang, 'overlay.desc3')}</code>{tFor($lang, 'overlay.desc4')}<strong>{tFor($lang, 'overlay.desc5')}</strong>{tFor($lang, 'overlay.desc6')}<code>{tFor($lang, 'overlay.desc7')}</code>{tFor($lang, 'overlay.subtitle')}
  </p>

  {#if profiles.length === 0}
    <div class="empty-state">
      <p>{tFor($lang, 'overlay.empty.hint')}</p>
      <p class="muted">{tFor($lang, 'overlay.empty.action')}</p>
    </div>
  {:else}
    <div class="profile-list">
      {#each profiles as [id, p] (id)}
        {@const isActive = $config.profile === id}
        <div class="profile-card" class:active={isActive}>
          <div class="card-header">
            <div class="title-row">
              {#if editingProfileId === id}
                <input
                  class="rename-input"
                  type="text"
                  aria-label="rename profile"
                  bind:value={renameProfileDraft}
                  onkeydown={renameProfileKeydown}
                  onblur={commitRenameProfile}
                  data-autofocus
                />
                {#if renameProfileError}<span class="rename-error">{renameProfileError}</span>{/if}
              {:else}
                <button
                  class="profile-id profile-id-btn"
                  type="button"
                  title={tFor($lang, 'rename.title')}
                  onclick={() => startRenameProfile(id)}
                >{id}</button>
                {#if isActive}<span class="badge-active">● {tFor($lang, 'common.loaded')}</span>{/if}
                <button class="btn-icon" title={tFor($lang, 'rename.title')} onclick={() => startRenameProfile(id)}>✎</button>
              {/if}
            </div>
            <button class="btn-icon danger" onclick={() => removeProfile(id)}>✕</button>
          </div>

          <div class="section-label">{tFor($lang, 'profiles.section.model')}</div>
          <div class="form-grid">
            <div class="input-group">
              <label for="p-model-{id}">model <span class="schema-ref">§schema</span></label>
              <div class="model-row">
                <div class="model-row-input">
                  {#if fetchedModelsFor(p.model_provider).length > 0 && fetchedModelsFor(p.model_provider).includes(p.model)}
                    <select id="p-model-{id}" class="text-input"
                      onchange={(e) => updateProfile(id, { model: e.currentTarget.value })}>
                      <option value="">{tFor($lang, 'common.inherit')}</option>
                      {#each fetchedModelsFor(p.model_provider) as m (m)}
                        <option value={m} selected={p.model === m}>{m}</option>
                      {/each}
                    </select>
                  {:else}
                    {#if fetchedModelsFor(p.model_provider).length > 0}
                      <select id="p-model-{id}" class="text-input"
                        onchange={(e) => {
                          const v = e.currentTarget.value;
                          if (v !== '') updateProfile(id, { model: v });
                        }}>
                        <option value="" disabled selected>{tFor($lang, 'models.fetch.choose')}</option>
                        {#each fetchedModelsFor(p.model_provider) as m (m)}
                          <option value={m}>{m}</option>
                        {/each}
                      </select>
                    {/if}
                    <input type="text" class="text-input" placeholder={tFor($lang, 'models.fetch.placeholder')}
                      value={p.model}
                      oninput={(e) => updateProfile(id, { model: e.currentTarget.value })} />
                  {/if}
                </div>
                <button type="button" class="sync-btn"
                  disabled={!p.model_provider || $fetchingModelsProvider === p.model_provider}
                  title={!p.model_provider
                    ? tFor($lang, 'models.fetch.noprovider')
                    : ($fetchingModelsProvider === p.model_provider
                        ? tFor($lang, 'models.fetch.btn.busy')
                        : tFor($lang, 'models.fetch.btn'))}
                  onclick={() => refreshProfileModels(id, p.model_provider)}
                >{#if $fetchingModelsProvider === p.model_provider}⏳{:else}↻{/if}</button>
              </div>
              {#if profileFetchError[id]}
                <p class="hint error">⚠ {tFor($lang, 'models.fetch.error')}: {profileFetchError[id]}</p>
              {/if}
              <p class="hint">
                {#if !p.model_provider}
                  {tFor($lang, 'models.fetch.noprovider')}
                {:else if fetchedModelsFor(p.model_provider).length === 0}
                  {tFor($lang, 'models.fetch.never')}
                {:else}
                  {tFor($lang, 'models.fetch.hint')}<strong>{$providerModels[p.model_provider].source_url}</strong>{tFor($lang, 'models.fetch.hint2')} ({fetchedModelsFor(p.model_provider).length})
                {/if}
              </p>
            </div>
            <div class="input-group">
              <label for="p-prov-{id}">model_provider <span class="schema-ref">§schema</span></label>
              <select id="p-prov-{id}" value={p.model_provider}
                onchange={(e) => updateProfile(id, { model_provider: e.currentTarget.value })}
                class="text-input">
                <option value="">{tFor($lang, 'common.inherit')}</option>
                {#each providerIds as pid (pid)}
                  <option value={pid}>{$config.model_providers[pid].name || pid}</option>
                {/each}
              </select>
            </div>
          </div>

          <div class="section-label">{tFor($lang, 'profiles.section.instr')}</div>
          <div class="form-grid">
            <div class="input-group full-width">
              <label for="p-instr-{id}">instructions <span class="schema-ref">§schema</span></label>
              <textarea id="p-instr-{id}" rows="3" placeholder={tFor($lang, 'common.inherit')}
                value={p.instructions}
                oninput={(e) => updateProfile(id, { instructions: e.currentTarget.value })}
                class="text-input"></textarea>
            </div>
            <div class="input-group full-width">
              <label for="p-dev-{id}">developer_instructions <span class="schema-ref">§schema</span></label>
              <textarea id="p-dev-{id}" rows="2" placeholder={tFor($lang, 'common.inherit')}
                value={p.developer_instructions}
                oninput={(e) => updateProfile(id, { developer_instructions: e.currentTarget.value })}
                class="text-input"></textarea>
            </div>
          </div>

          <div class="section-label">{tFor($lang, 'profiles.section.behaviour')}</div>
          <div class="form-grid">
            <div class="input-group">
              <label for="p-effort-{id}">model_reasoning_effort</label>
              <input id="p-effort-{id}" type="text" value={p.model_reasoning_effort}
                oninput={(e) => updateProfile(id, { model_reasoning_effort: e.currentTarget.value })}
                class="text-input" />
            </div>
            <div class="input-group">
              <label for="p-summary-{id}">model_reasoning_summary</label>
              <select id="p-summary-{id}" value={p.model_reasoning_summary}
                onchange={(e) => updateProfile(id, { model_reasoning_summary: e.currentTarget.value })}
                class="text-input">
                <option value="">{tFor($lang, 'common.inherit')}</option>
                {#each REASONING_SUMMARY_OPTIONS as opt (opt)}<option value={opt}>{opt}</option>{/each}
              </select>
            </div>
            <div class="input-group">
              <label for="p-verb-{id}">model_verbosity</label>
              <select id="p-verb-{id}" value={p.model_verbosity}
                onchange={(e) => updateProfile(id, { model_verbosity: e.currentTarget.value })}
                class="text-input">
                <option value="">{tFor($lang, 'common.inherit')}</option>
                {#each VERBOSITY_OPTIONS as opt (opt)}<option value={opt}>{opt}</option>{/each}
              </select>
            </div>
            <div class="input-group">
              <label for="p-tier-{id}">service_tier</label>
              <input id="p-tier-{id}" type="text" value={p.service_tier}
                oninput={(e) => updateProfile(id, { service_tier: e.currentTarget.value })}
                class="text-input" />
            </div>
            <div class="input-group">
              <label for="p-personality-{id}">personality</label>
              <select id="p-personality-{id}" value={p.personality}
                onchange={(e) => updateProfile(id, { personality: e.currentTarget.value })}
                class="text-input">
                <option value="">{tFor($lang, 'common.inherit')}</option>
                {#each PERSONALITY_OPTIONS as opt (opt)}<option value={opt}>{opt}</option>{/each}
              </select>
            </div>
            <div class="input-group">
              <label for="p-sandbox-{id}">sandbox_mode</label>
              <select id="p-sandbox-{id}" value={p.sandbox_mode ?? ''}
                onchange={(e) => updateProfile(id, { sandbox_mode: e.currentTarget.value ? (e.currentTarget.value as ConfigProfile['sandbox_mode']) : undefined })}
                class="text-input">
                <option value="">{tFor($lang, 'common.inherit')}</option>
                {#each SANDBOX_MODE_OPTIONS as opt (opt)}<option value={opt}>{opt}</option>{/each}
              </select>
            </div>
            <div class="input-group">
              <label for="p-websearch-{id}">web_search</label>
              <select id="p-websearch-{id}" value={p.web_search ?? ''}
                onchange={(e) => updateProfile(id, { web_search: e.currentTarget.value ? (e.currentTarget.value as ConfigProfile['web_search']) : undefined })}
                class="text-input">
                <option value="">{tFor($lang, 'common.inherit')}</option>
                {#each WEB_SEARCH_MODE_OPTIONS as opt (opt)}<option value={opt}>{opt}</option>{/each}
              </select>
            </div>
          </div>

          <div class="section-label">{tFor($lang, 'profiles.section.endpoints')}</div>
          <div class="form-grid">
            <div class="input-group">
              <label for="p-chatgpt-{id}">chatgpt_base_url</label>
              <input id="p-chatgpt-{id}" type="text" value={p.chatgpt_base_url}
                oninput={(e) => updateProfile(id, { chatgpt_base_url: e.currentTarget.value })}
                class="text-input" />
            </div>
            <div class="input-group">
              <label for="p-openai-{id}">openai_base_url</label>
              <input id="p-openai-{id}" type="text" value={p.openai_base_url}
                oninput={(e) => updateProfile(id, { openai_base_url: e.currentTarget.value })}
                class="text-input" />
            </div>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .profile-editor { max-width: 900px; }
  .page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem; }
  .page-header h1 { font-size: 1.5rem; }
  .page-desc { font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 1.5rem; }
  .page-desc code { font-size: 0.85em; }
  .empty-state { text-align: center; padding: 2rem 1rem; background: var(--bg-secondary); border: 1px dashed var(--border); border-radius: 0.5rem; }
  .muted { color: var(--text-secondary); font-size: 0.85rem; }
  .profile-list { display: flex; flex-direction: column; gap: 1rem; }
  .profile-card { background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 0.5rem; padding: 1rem 1.25rem; }
  .profile-card.active { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent) inset; }
  .card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem; }
  .title-row { display: flex; align-items: center; gap: 0.5rem; }
  .profile-id { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.85rem; color: var(--accent); background: var(--bg-tertiary); padding: 0.15rem 0.5rem; border-radius: 0.25rem; }
  .badge-active { font-size: 0.65rem; color: var(--success); background: rgba(34, 197, 94, 0.15); padding: 0.1rem 0.4rem; border-radius: 9999px; text-transform: uppercase; }
  .section-label { font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; margin: 0.75rem 0 0.4rem; }
  .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem 0.8rem; }
  .input-group { display: flex; flex-direction: column; gap: 0.25rem; }
  .input-group.full-width { grid-column: 1 / -1; }
  .input-group label { font-size: 0.7rem; color: var(--text-secondary); display: flex; align-items: baseline; gap: 0.4rem; }
  .schema-ref { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.65rem; color: var(--accent); background: var(--bg-tertiary); padding: 0.05rem 0.3rem; border-radius: 0.2rem; }
  .text-input { width: 100%; padding: 0.5rem 0.65rem; background: var(--bg-tertiary); border: 1px solid var(--border); border-radius: 0.35rem; color: var(--text-primary); font-size: 0.85rem; font-family: inherit; resize: vertical; }
  select.text-input { cursor: pointer; }
  .text-input:focus { outline: none; border-color: var(--accent); }
  .btn { padding: 0.35rem 0.75rem; border-radius: 0.35rem; font-size: 0.8rem; cursor: pointer; border: 1px solid transparent; background: var(--bg-tertiary); color: var(--text-primary); font-family: inherit; }
  .btn-primary { background: var(--accent); border-color: var(--accent); }
  .btn-icon { background: none; border: none; color: var(--text-secondary); cursor: pointer; padding: 0.3rem 0.5rem; border-radius: 0.25rem; font-size: 0.9rem; }
  .btn-icon.danger:hover { color: var(--error); background: var(--bg-tertiary); }
  .profile-id-btn { border: 1px dashed transparent; cursor: text; font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.85rem; color: var(--accent); background: var(--bg-tertiary); padding: 0.15rem 0.5rem; border-radius: 0.25rem; }
  .profile-id-btn:hover { border-color: var(--border); }
  .rename-input { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.85rem; color: var(--accent); background: var(--bg-tertiary); border: 1px solid var(--accent); border-radius: 0.25rem; padding: 0.15rem 0.5rem; min-width: 8rem; outline: none; }
  .rename-error { color: var(--error); font-size: 0.7rem; margin-left: 0.5rem; }
  .model-row { display: flex; align-items: stretch; gap: 0.4rem; }
  .model-row-input { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.4rem; }
  .sync-btn { padding: 0 0.7rem; font-size: 1rem; background: var(--bg-tertiary); border: 1px solid var(--border); border-radius: 0.35rem; color: var(--accent); cursor: pointer; }
  .sync-btn:hover:not(:disabled) { background: var(--accent); color: var(--bg-primary); border-color: var(--accent); }
  .sync-btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .hint.error { color: var(--error); }
</style>

