<script lang="ts">
  import { config } from '$stores/config';
  import {
    PERSONALITY_OPTIONS,
    VERBOSITY_OPTIONS,
    REASONING_SUMMARY_OPTIONS,
    SANDBOX_MODE_OPTIONS,
    WEB_SEARCH_MODE_OPTIONS,
  } from '$types/config';
  import { lang, tFor } from '$lib/i18n';
  import { providerModels, fetchingModelsProvider } from '$stores/config';
  import { refreshProviderModels } from '$lib/tauri-api';
  import { configToJson } from '$lib/utils';

  const cfg = $derived($config);
  const providerIds = $derived(Object.keys($config.model_providers ?? {}));
  const profileIds = $derived(Object.keys($config.profiles ?? {}));

  function setField<K extends keyof typeof cfg>(k: K, v: (typeof cfg)[K]) {
    $config = { ...$config, [k]: v };
  }

  const activeProvider = $derived($config.model_provider);
  const availableFetchedModels = $derived(
    activeProvider && $providerModels[activeProvider]
      ? $providerModels[activeProvider].models
      : []
  );

  let modelFetchError = $state('');
  let modelFetchErrorFor = $state('');
  async function refreshModels() {
    if (!activeProvider) return;
    modelFetchError = '';
    modelFetchErrorFor = activeProvider;
    const err = await refreshProviderModels(activeProvider, configToJson($config));
    if (err) { modelFetchError = err; }
  }
</script>

<div class="config-editor">
  <h1>{tFor($lang, 'config.title')}</h1>
  <p class="page-desc">
    {tFor($lang, 'config.desc')}<code>// §schema</code>{tFor($lang, 'config.desc2')}<code>{tFor($lang, 'config.desc3')}</code>{tFor($lang, 'config.desc4')}<code>mcp_servers</code>, <code>hooks</code>, <code>features</code>, <code>tui</code>, <code>tools</code>{tFor($lang, 'config.desc5')}
  </p>

  <section class="form-section">
    <h2>{tFor($lang, 'config.section.model')}</h2>
    <p class="section-desc">{tFor($lang, 'config.section.model.desc')}</p>

    <div class="input-group">
      <label for="cfg-model">{tFor($lang, 'config.label.model')} <span class="schema-ref">§schema: model</span></label>
      <div class="model-row">
        <div class="model-row-input">
          {#if availableFetchedModels.length > 0 && availableFetchedModels.includes(cfg.model)}
            <select id="cfg-model" class="text-input"
              onchange={(e) => setField('model', e.currentTarget.value)}>
              <option value="" disabled>{tFor($lang, 'common.unset')}</option>
              {#each availableFetchedModels as m (m)}
                <option value={m} selected={cfg.model === m}>{m}</option>
              {/each}
            </select>
          {:else}
            {#if availableFetchedModels.length > 0}
              <select id="cfg-model" class="text-input"
                onchange={(e) => {
                  const v = e.currentTarget.value;
                  if (v !== '') setField('model', v);
                }}>
                <option value="" disabled selected>{tFor($lang, 'models.fetch.choose')}</option>
                {#each availableFetchedModels as m (m)}
                  <option value={m}>{m}</option>
                {/each}
              </select>
            {/if}
            <input type="text" class="text-input" placeholder={tFor($lang, 'models.fetch.placeholder')}
              value={cfg.model}
              oninput={(e) => setField('model', e.currentTarget.value)} />
          {/if}
        </div>
        <button type="button" class="sync-btn"
          disabled={!activeProvider || $fetchingModelsProvider === activeProvider}
          title={!activeProvider
            ? tFor($lang, 'models.fetch.noprovider')
            : ($fetchingModelsProvider === activeProvider
                ? tFor($lang, 'models.fetch.btn.busy')
                : tFor($lang, 'models.fetch.btn'))}
          onclick={refreshModels}
        >{#if $fetchingModelsProvider === activeProvider}⏳{:else}↻{/if}</button>
      </div>
      {#if modelFetchError && modelFetchErrorFor === activeProvider}
        <p class="hint error">⚠ {tFor($lang, 'models.fetch.error')}: {modelFetchError}</p>
      {/if}
      <p class="hint">
        {#if !activeProvider}
          {tFor($lang, 'models.fetch.noprovider')}
        {:else if availableFetchedModels.length === 0}
          {tFor($lang, 'models.fetch.never')} — <em>{tFor($lang, 'models.fetch.models_for')} {activeProvider} {tFor($lang, 'models.fetch.models_for2')}</em>
        {:else}
          {tFor($lang, 'models.fetch.hint')}<strong>{$providerModels[activeProvider].source_url}</strong>{tFor($lang, 'models.fetch.hint2')} ({availableFetchedModels.length})
        {/if}
      </p>
    </div>

    <div class="input-group">
      <label for="cfg-provider">{tFor($lang, 'config.label.model_provider')} <span class="schema-ref">§schema: model_provider</span></label>
      <select id="cfg-provider" value={cfg.model_provider}
        onchange={(e) => setField('model_provider', e.currentTarget.value)}
        class="text-input">
        <option value="">{tFor($lang, 'config.provider.inherit')}</option>
        {#each providerIds as id (id)}
          <option value={id}>{$config.model_providers[id].name || id}</option>
        {/each}
      </select>
      <p class="hint">{tFor($lang, 'config.hint.provider')}<strong>{tFor($lang, 'config.hint.provider2')}</strong>{tFor($lang, 'config.hint.provider3')}</p>
    </div>
  </section>

  <section class="form-section">
    <h2>{tFor($lang, 'config.section.profile')}</h2>
    <p class="section-desc">
      {tFor($lang, 'config.section.profile.desc')}<code>{tFor($lang, 'config.section.profile.desc2')}</code>{tFor($lang, 'config.section.profile.desc3')}<strong>{tFor($lang, 'config.section.profile.desc4')}</strong>{tFor($lang, 'config.section.profile.desc5')}
    </p>

    <div class="input-group">
      <label for="cfg-profile">{tFor($lang, 'config.label.profile')} <span class="schema-ref">§schema: profile</span></label>
      <select id="cfg-profile" value={cfg.profile}
        onchange={(e) => setField('profile', e.currentTarget.value)}
        class="text-input">
        <option value="">{tFor($lang, 'config.profile.inherit')}</option>
        {#each profileIds as id (id)}
          <option value={id}>{id}</option>
        {/each}
      </select>
    </div>
  </section>

  <section class="form-section">
    <h2>{tFor($lang, 'config.section.instr')}</h2>

    <div class="input-group">
      <label for="cfg-instr">{tFor($lang, 'config.label.instructions')} <span class="schema-ref">§schema: instructions</span></label>
      <textarea id="cfg-instr" rows="6" value={cfg.instructions}
        oninput={(e) => setField('instructions', e.currentTarget.value)}
        class="text-input" placeholder={tFor($lang, 'config.placeholder.instr')}></textarea>
    </div>

    <div class="input-group">
      <label for="cfg-dev-instr">{tFor($lang, 'config.label.dev_instr')} <span class="schema-ref">§schema: developer_instructions</span></label>
      <textarea id="cfg-dev-instr" rows="4" value={cfg.developer_instructions}
        oninput={(e) => setField('developer_instructions', e.currentTarget.value)}
        class="text-input" placeholder={tFor($lang, 'config.placeholder.dev_instr')}></textarea>
    </div>
  </section>

  <section class="form-section">
    <h2>{tFor($lang, 'config.label.effort').startsWith('model_') ? '模型行为' : 'Model behaviour'}</h2>

    <div class="grid-2">
      <div class="input-group">
        <label for="cfg-effort">{tFor($lang, 'config.label.effort')} <span class="schema-ref">§schema: model_reasoning_effort</span></label>
        <input id="cfg-effort" type="text" placeholder={tFor($lang, 'config.placeholder.effort')}
          value={cfg.model_reasoning_effort}
          oninput={(e) => setField('model_reasoning_effort', e.currentTarget.value)}
          class="text-input" />
      </div>

      <div class="input-group">
        <label for="cfg-summary">{tFor($lang, 'config.label.summary')} <span class="schema-ref">§schema: model_reasoning_summary</span></label>
        <select id="cfg-summary" value={cfg.model_reasoning_summary}
          onchange={(e) => setField('model_reasoning_summary', e.currentTarget.value)}
          class="text-input">
          <option value="">{tFor($lang, 'common.unset')}</option>
          {#each REASONING_SUMMARY_OPTIONS as opt (opt)}<option value={opt}>{opt}</option>{/each}
        </select>
      </div>

      <div class="input-group">
        <label for="cfg-verbosity">{tFor($lang, 'config.label.verbosity')} <span class="schema-ref">§schema: model_verbosity</span></label>
        <select id="cfg-verbosity" value={cfg.model_verbosity}
          onchange={(e) => setField('model_verbosity', e.currentTarget.value)}
          class="text-input">
          <option value="">{tFor($lang, 'common.unset')}</option>
          {#each VERBOSITY_OPTIONS as opt (opt)}<option value={opt}>{opt}</option>{/each}
        </select>
      </div>

      <div class="input-group">
        <label for="cfg-tier">{tFor($lang, 'config.label.tier')} <span class="schema-ref">§schema: service_tier</span></label>
        <input id="cfg-tier" type="text" placeholder={tFor($lang, 'config.placeholder.tier')}
          value={cfg.service_tier}
          oninput={(e) => setField('service_tier', e.currentTarget.value)}
          class="text-input" />
      </div>
    </div>
  </section>

  <section class="form-section">
    <h2>{$lang === 'zh' ? '行为' : 'Behaviour'}</h2>

    <div class="grid-2">
      <div class="input-group">
        <label for="cfg-personality">{tFor($lang, 'config.label.personality')} <span class="schema-ref">§schema: personality</span></label>
        <select id="cfg-personality" value={cfg.personality}
          onchange={(e) => setField('personality', e.currentTarget.value)}
          class="text-input">
          <option value="">{tFor($lang, 'common.unset')}</option>
          {#each PERSONALITY_OPTIONS as opt (opt)}<option value={opt}>{opt}</option>{/each}
        </select>
      </div>

      <div class="input-group">
        <label for="cfg-sandbox">{tFor($lang, 'config.label.sandbox')} <span class="schema-ref">§schema: sandbox_mode</span></label>
        <select id="cfg-sandbox" value={cfg.sandbox_mode ?? ''}
          onchange={(e) => setField('sandbox_mode', e.currentTarget.value ? (e.currentTarget.value as typeof cfg.sandbox_mode) : undefined)}
          class="text-input">
          <option value="">{tFor($lang, 'common.unset')}</option>
          {#each SANDBOX_MODE_OPTIONS as opt (opt)}<option value={opt}>{opt}</option>{/each}
        </select>
      </div>

      <div class="input-group">
        <label for="cfg-websearch">{tFor($lang, 'config.label.websearch')} <span class="schema-ref">§schema: web_search</span></label>
        <select id="cfg-websearch" value={cfg.web_search ?? ''}
          onchange={(e) => setField('web_search', e.currentTarget.value ? (e.currentTarget.value as typeof cfg.web_search) : undefined)}
          class="text-input">
          <option value="">{tFor($lang, 'common.unset')}</option>
          {#each WEB_SEARCH_MODE_OPTIONS as opt (opt)}<option value={opt}>{opt}</option>{/each}
        </select>
      </div>

      <div class="input-group">
        <label for="cfg-approval">{tFor($lang, 'config.label.approval')} <span class="schema-ref">§schema: approval_policy</span></label>
        <select id="cfg-approval"
          value={typeof cfg.approval_policy === 'string' ? cfg.approval_policy : cfg.approval_policy ? '__granular__' : ''}
          onchange={(e) => {
            const v = e.currentTarget.value;
            if (v === '') setField('approval_policy', undefined);
            else if (v === '__granular__') setField('approval_policy', { granular: {} });
            else setField('approval_policy', v as typeof cfg.approval_policy);
          }}
          class="text-input">
          <option value="">{tFor($lang, 'common.unset')}</option>
          <option value="untrusted">untrusted</option>
          <option value="on-request">on-request</option>
          <option value="never">never</option>
          <option value="__granular__">{tFor($lang, 'config.approval.granular')}</option>
        </select>
      </div>
    </div>
  </section>

  <section class="form-section">
    <h2>{tFor($lang, 'config.section.endpoints')}</h2>

    <div class="input-group">
      <label for="cfg-chatgpt">{tFor($lang, 'config.label.chatgpt')} <span class="schema-ref">§schema: chatgpt_base_url</span></label>
      <input id="cfg-chatgpt" type="text" placeholder={tFor($lang, 'config.placeholder.chatgpt')}
        value={cfg.chatgpt_base_url}
        oninput={(e) => setField('chatgpt_base_url', e.currentTarget.value)}
        class="text-input" />
    </div>

    <div class="input-group">
      <label for="cfg-openai">{tFor($lang, 'config.label.openai')} <span class="schema-ref">§schema: openai_base_url</span></label>
      <input id="cfg-openai" type="text" placeholder={tFor($lang, 'config.placeholder.openai')}
        value={cfg.openai_base_url}
        oninput={(e) => setField('openai_base_url', e.currentTarget.value)}
        class="text-input" />
    </div>
  </section>
</div>

<style>
  .config-editor { max-width: 800px; }
  .config-editor h1 { font-size: 1.5rem; margin-bottom: 0.5rem; }
  .page-desc { font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 1.5rem; }
  .page-desc code { font-size: 0.85em; }
  .form-section { margin-bottom: 1.5rem; padding-bottom: 1.25rem; border-bottom: 1px solid var(--border); }
  .form-section:last-child { border-bottom: none; }
  .form-section h2 { font-size: 1rem; margin-bottom: 0.25rem; }
  .section-desc { font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 0.75rem; }
  .input-group { display: flex; flex-direction: column; gap: 0.3rem; margin-bottom: 0.75rem; }
  .input-group label { font-size: 0.8rem; color: var(--text-secondary); display: flex; align-items: baseline; gap: 0.5rem; }
  .schema-ref { font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace; font-size: 0.7rem; color: var(--accent); background: var(--bg-tertiary); padding: 0.05rem 0.35rem; border-radius: 0.2rem; }
  .text-input { width: 100%; padding: 0.55rem 0.75rem; background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 0.375rem; color: var(--text-primary); font-size: 0.875rem; font-family: inherit; transition: border-color 0.15s; resize: vertical; }
  select.text-input { cursor: pointer; }
  .text-input:focus { outline: none; border-color: var(--accent); }
  .text-input::placeholder { color: var(--text-secondary); opacity: 0.6; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem 1rem; }
  .hint { font-size: 0.75rem; color: var(--text-secondary); margin-top: 0.25rem; }
  .model-row { display: flex; align-items: stretch; gap: 0.4rem; }
  .model-row-input { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 0.4rem; }
  .sync-btn { padding: 0 0.7rem; font-size: 1rem; background: var(--bg-tertiary); border: 1px solid var(--border); border-radius: 0.35rem; color: var(--accent); cursor: pointer; }
  .sync-btn:hover:not(:disabled) { background: var(--accent); color: var(--bg-primary); border-color: var(--accent); }
  .sync-btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .hint.error { color: var(--error); }
</style>