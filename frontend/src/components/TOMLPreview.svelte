<script lang="ts">
  import { previewTOML, validation, config } from '$stores/config';
  import { validateConfig } from '$lib/tauri-api';
  import { configToJson } from '$lib/utils';
  import { lang, tFor } from '$lib/i18n';

  let showValidation = $state(false);
  let validationTimer: ReturnType<typeof setTimeout>;

  $effect(() => {
    const _ = JSON.stringify($config);
    clearTimeout(validationTimer);
    validationTimer = setTimeout(async () => {
      if ($config) {
        try {
          const json = configToJson($config);
          const result = await validateConfig(json);
          $validation = result;
        } catch (e) { /* ignore */ }
      }
    }, 500);
    return () => clearTimeout(validationTimer);
  });

  function handleCopy() {
    navigator.clipboard.writeText($previewTOML);
  }
</script>

<div class="preview-container">
  <div class="preview-header">
    <h3>{tFor($lang, 'preview.title')}</h3>
    <div class="preview-actions">
      <button class="btn-icon" onclick={handleCopy} title={tFor($lang, 'preview.copy')}>📋</button>
      <button class="btn-icon" onclick={() => { showValidation = !showValidation }} title={tFor($lang, 'preview.toggle.validation')}>🔍</button>
    </div>
  </div>

  {#if showValidation && $validation.issues.length > 0}
    <div class="validation-panel">
      {#each $validation.issues as issue (issue.path + issue.message)}
        <div class="validation-issue" class:error={issue.severity === 'error'} class:warning={issue.severity === 'warning'}>
          <span class="issue-severity">{issue.severity === 'error' ? '❌' : '⚠️'}</span>
          <div class="issue-content">
            <code class="issue-path">{issue.path}</code>
            <span class="issue-message">{issue.message}</span>
          </div>
        </div>
      {/each}
    </div>
  {:else if showValidation && $validation.valid}
    <div class="validation-ok">{tFor($lang, 'preview.allok')}</div>
  {/if}

  <pre class="toml-code"><code>{#if $previewTOML}{$previewTOML}{:else}{tFor($lang, 'preview.empty')}{/if}</code></pre>
</div>

<style>
  .preview-container { height: 100%; display: flex; flex-direction: column; }
  .preview-header { display: flex; align-items: center; justify-content: space-between; padding: 0.75rem 1rem; border-bottom: 1px solid var(--border); background: var(--bg-secondary); }
  .preview-header h3 { font-size: 0.875rem; font-weight: 600; color: var(--text-primary); }
  .preview-actions { display: flex; gap: 0.25rem; }
  .btn-icon { background: none; border: none; color: var(--text-secondary); cursor: pointer; padding: 0.25rem 0.5rem; border-radius: 0.25rem; font-size: 1rem; transition: all 0.15s; }
  .btn-icon:hover { background: var(--bg-tertiary); color: var(--text-primary); }
  .validation-panel { max-height: 200px; overflow-y: auto; border-bottom: 1px solid var(--border); }
  .validation-issue { display: flex; align-items: flex-start; gap: 0.5rem; padding: 0.5rem 1rem; font-size: 0.8rem; border-bottom: 1px solid var(--border); }
  .validation-issue.error { background: rgba(239, 68, 68, 0.1); }
  .validation-issue.warning { background: rgba(245, 158, 11, 0.1); }
  .issue-content { display: flex; flex-direction: column; gap: 0.2rem; }
  .issue-path { color: var(--text-secondary); font-size: 0.75rem; }
  .issue-message { color: var(--text-primary); }
  .validation-ok { padding: 0.5rem 1rem; font-size: 0.8rem; color: var(--success); background: rgba(34, 197, 94, 0.1); border-bottom: 1px solid var(--border); }
  .toml-code { flex: 1; overflow: auto; padding: 1rem; margin: 0; font-size: 0.8rem; line-height: 1.7; color: var(--text-primary); background: var(--bg-primary); }
</style>