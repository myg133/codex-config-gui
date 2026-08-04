<script lang="ts">
  import { config } from '$stores/config';
  import type { RawMcpServerConfig } from '$types/config';
  import { lang, tFor } from '$lib/i18n';

  const cfg = $derived($config);
  const servers = $derived((cfg.mcp_servers ?? {}) as Record<string, RawMcpServerConfig>);

  function setServers(next: Record<string, RawMcpServerConfig>) {
    $config = { ...$config, mcp_servers: next };
  }

  function addServer() {
    const used = new Set(Object.keys(servers));
    let name = 'new-mcp';
    let i = 1;
    while (used.has(name)) name = 'new-mcp-' + (++i);
    setServers({ ...servers, [name]: { enabled: true } });
  }

  function removeServer(name: string) {
    const next = { ...servers };
    delete next[name];
    setServers(next);
  }

  function renameServer(oldName: string, newName: string) {
    const trimmed = newName.trim();
    if (trimmed === '' || trimmed === oldName) return;
    if (Object.prototype.hasOwnProperty.call(servers, trimmed)) return;
    const next: Record<string, RawMcpServerConfig> = {};
    for (const k of Object.keys(servers)) {
      if (k === oldName) next[trimmed] = servers[k];
      else next[k] = servers[k];
    }
    setServers(next);
  }

  function patchServer(name: string, patch: Partial<RawMcpServerConfig>) {
    setServers({ ...servers, [name]: { ...servers[name], ...patch } });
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
</script>

<div class="mcp-page">
  <h1>{tFor($lang, 'mcp.title')}</h1>
  <p class="page-desc">
    {tFor($lang, 'mcp.desc')}
    <code>// §schema: mcp_servers</code>
    {tFor($lang, 'mcp.desc2')}
    <a href="https://learn.chatgpt.com/docs/config-reference" target="_blank" rel="noopener noreferrer">
      {tFor($lang, 'mcp.docslink')}
    </a>
  </p>

  <div class="actions-row">
    <button class="btn btn-primary" onclick={addServer}>+ {tFor($lang, 'mcp.add')}</button>
  </div>

  {#if Object.keys(servers).length === 0}
    <div class="empty-state">
      <p>{tFor($lang, 'mcp.empty')}</p>
      <p class="hint">{tFor($lang, 'mcp.empty.hint')}</p>
    </div>
  {:else}
    <ul class="server-list">
      {#each Object.entries(servers) as [name, server] (name)}
        <li class="server-card">
          <div class="server-header">
            <input
              class="server-name-input"
              type="text"
              value={name}
              onchange={(e) => renameServer(name, e.currentTarget.value)}
              aria-label="Server name"
            />
            <label class="enabled-toggle">
              <input
                type="checkbox"
                checked={server.enabled !== false}
                onchange={(e) => patchServer(name, { enabled: e.currentTarget.checked })}
              />
              {tFor($lang, 'mcp.enabled')}
            </label>
            <button class="btn btn-outline btn-danger" onclick={() => removeServer(name)}>
              {tFor($lang, 'mcp.remove')}
            </button>
          </div>

          <div class="grid-2">
            <div class="input-group">
              <label>
                {tFor($lang, 'mcp.command')}
                <span class="schema-ref">§schema: mcp_servers[].command</span>
              </label>
              <input type="text" placeholder="npx" value={server.command ?? ''}
                oninput={(e) => patchServer(name, { command: e.currentTarget.value || undefined })}
                class="text-input" />
            </div>
            <div class="input-group">
              <label>
                {tFor($lang, 'mcp.url')}
                <span class="schema-ref">§schema: mcp_servers[].url</span>
              </label>
              <input type="text" placeholder="https://example.com/mcp" value={server.url ?? ''}
                oninput={(e) => patchServer(name, { url: e.currentTarget.value || undefined })}
                class="text-input" />
            </div>
            <div class="input-group full">
              <label>
                {tFor($lang, 'mcp.args')}
                <span class="schema-ref">§schema: mcp_servers[].args</span>
              </label>
              <textarea rows="3" placeholder={tFor($lang, 'mcp.args.hint')}
                value={serializeList(server.args)}
                oninput={(e) => patchServer(name, { args: parseList(e.currentTarget.value) })}
                class="text-input"></textarea>
            </div>
            <div class="input-group">
              <label>
                {tFor($lang, 'mcp.cwd')}
                <span class="schema-ref">§schema: mcp_servers[].cwd</span>
              </label>
              <input type="text" placeholder="/path/to/working-dir" value={server.cwd ?? ''}
                oninput={(e) => patchServer(name, { cwd: e.currentTarget.value || undefined })}
                class="text-input" />
            </div>
            <div class="input-group">
              <label>
                {tFor($lang, 'mcp.bearer_env')}
                <span class="schema-ref">§schema: mcp_servers[].bearer_token_env_var</span>
              </label>
              <input type="text" placeholder="MY_MCP_TOKEN" value={server.bearer_token_env_var ?? ''}
                oninput={(e) => patchServer(name, { bearer_token_env_var: e.currentTarget.value || undefined })}
                class="text-input" />
            </div>
            <div class="input-group full">
              <label>
                {tFor($lang, 'mcp.env')}
                <span class="schema-ref">§schema: mcp_servers[].env</span>
              </label>
              <textarea rows="3" placeholder="KEY=value (one per line)"
                value={serializeKv(server.env)}
                oninput={(e) => patchServer(name, { env: parseKv(e.currentTarget.value) })}
                class="text-input"></textarea>
            </div>
            <div class="input-group full">
              <label>
                {tFor($lang, 'mcp.headers')}
                <span class="schema-ref">§schema: mcp_servers[].http_headers</span>
              </label>
              <textarea rows="2" placeholder="Authorization=Bearer xyz"
                value={serializeKv(server.http_headers)}
                oninput={(e) => patchServer(name, { http_headers: parseKv(e.currentTarget.value) })}
                class="text-input"></textarea>
            </div>
            <div class="input-group full">
              <label>
                {tFor($lang, 'mcp.enabled_tools')}
                <span class="schema-ref">§schema: mcp_servers[].enabled_tools</span>
              </label>
              <textarea rows="2" placeholder={tFor($lang, 'mcp.tools.hint')}
                value={serializeList(server.enabled_tools)}
                oninput={(e) => patchServer(name, { enabled_tools: parseList(e.currentTarget.value) })}
                class="text-input"></textarea>
            </div>
            <div class="input-group full">
              <label>
                {tFor($lang, 'mcp.disabled_tools')}
                <span class="schema-ref">§schema: mcp_servers[].disabled_tools</span>
              </label>
              <textarea rows="2" placeholder={tFor($lang, 'mcp.tools.hint')}
                value={serializeList(server.disabled_tools)}
                oninput={(e) => patchServer(name, { disabled_tools: parseList(e.currentTarget.value) })}
                class="text-input"></textarea>
            </div>
            <div class="input-group">
              <label>
                {tFor($lang, 'mcp.startup_ms')}
                <span class="schema-ref">§schema: mcp_servers[].startup_timeout_ms</span>
              </label>
              <input type="number" min="0" value={server.startup_timeout_ms ?? ''}
                oninput={(e) => patchServer(name, { startup_timeout_ms: e.currentTarget.value ? Number(e.currentTarget.value) : undefined })}
                class="text-input" />
            </div>
            <div class="input-group">
              <label>
                {tFor($lang, 'mcp.tool_timeout')}
                <span class="schema-ref">§schema: mcp_servers[].tool_timeout_sec</span>
              </label>
              <input type="number" min="0" value={server.tool_timeout_sec ?? ''}
                oninput={(e) => patchServer(name, { tool_timeout_sec: e.currentTarget.value ? Number(e.currentTarget.value) : undefined })}
                class="text-input" />
            </div>
            <div class="input-group full toggles">
              <label class="check">
                <input type="checkbox" checked={server.required === true}
                  onchange={(e) => patchServer(name, { required: e.currentTarget.checked || undefined })} />
                {tFor($lang, 'mcp.required')}
                <span class="schema-ref">§schema: mcp_servers[].required</span>
              </label>
              <label class="check">
                <input type="checkbox" checked={server.supports_parallel_tool_calls === true}
                  onchange={(e) => patchServer(name, { supports_parallel_tool_calls: e.currentTarget.checked || undefined })} />
                {tFor($lang, 'mcp.parallel')}
                <span class="schema-ref">§schema: mcp_servers[].supports_parallel_tool_calls</span>
              </label>
            </div>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .mcp-page { max-width: 920px; }
  .mcp-page h1 { font-size: 1.5rem; margin-bottom: 0.5rem; }
  .page-desc { color: var(--text-secondary); margin-bottom: 1rem; font-size: 0.875rem; line-height: 1.6; }
  .page-desc code { font-size: 0.75rem; background: var(--bg-tertiary); padding: 0.1em 0.4em; border-radius: 0.25em; }
  .actions-row { margin-bottom: 1rem; }

  .server-list { display: flex; flex-direction: column; gap: 0.75rem; list-style: none; padding: 0; }
  .server-card { background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 0.5rem; padding: 0.85rem 1rem; }
  .server-header { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.85rem; flex-wrap: wrap; }
  .server-name-input {
    font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', monospace;
    font-size: 0.95rem; font-weight: 600;
    background: var(--bg-tertiary); color: var(--text-primary);
    border: 1px solid var(--border); border-radius: 0.35rem;
    padding: 0.35rem 0.6rem; min-width: 14rem; flex: 1; min-width: 0;
  }
  .server-name-input:focus { outline: none; border-color: var(--accent); }
  .enabled-toggle { display: inline-flex; align-items: center; gap: 0.4rem; font-size: 0.85rem; color: var(--text-secondary); cursor: pointer; }
  .enabled-toggle input { accent-color: var(--accent); }

  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem; }
  .input-group { display: flex; flex-direction: column; gap: 0.3rem; }
  .input-group.full { grid-column: 1 / -1; }
  .input-group label { font-size: 0.8rem; color: var(--text-primary); display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; }
  .input-group .schema-ref {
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

  .empty-state { text-align: center; padding: 1.5rem 1rem; background: var(--bg-secondary); border: 1px dashed var(--border); border-radius: 0.5rem; }
  .empty-state p { margin: 0.2rem 0; }

  .btn { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.4rem 0.85rem; border-radius: 0.375rem; font-size: 0.8rem; cursor: pointer; transition: all 0.15s; border: 1px solid transparent; background: var(--bg-tertiary); color: var(--text-primary); font-family: inherit; }
  .btn:hover:not(:disabled) { opacity: 0.85; }
  .btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .btn-primary { background: var(--accent); border-color: var(--accent); }
  .btn-outline { background: transparent; border-color: var(--border); }
  .btn-outline:hover:not(:disabled) { background: var(--bg-tertiary); }
  .btn-danger { color: var(--error); border-color: var(--border); }
  .btn-danger:hover:not(:disabled) { background: rgba(239, 68, 68, 0.1); border-color: var(--error); }

  .hint { color: var(--text-secondary); font-size: 0.8rem; margin-top: 0.5rem; }
</style>
