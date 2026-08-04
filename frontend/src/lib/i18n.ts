// =====================================================================
// Minimal i18n: two languages, simple key→string lookup.
// §schema: not applicable (UI-only)
// =====================================================================

import { writable, type Writable } from 'svelte/store';

export type Lang = 'zh' | 'en';

/** Detect default language from the browser, fallback to 'zh'. */
function detectDefaultLang(): Lang {
  if (typeof navigator === 'undefined') return 'zh';
  const l = navigator.language?.toLowerCase() ?? '';
  return l.startsWith('zh') ? 'zh' : 'en';
}

export const lang: Writable<Lang> = writable<Lang>(detectDefaultLang());

function pickByLang<T>(zh: T, en: T, current: Lang): T {
  return current === 'zh' ? zh : en;
}

/** Single key, both languages inlined. */
function bi(zh: string, en: string): (l: Lang) => string {
  return (l) => pickByLang(zh, en, l);
}

type Dict = Record<string, (l: Lang) => string>;

const dict: Dict = {
  // ─── Common ────────────────────────────────────────────
  'common.save':                bi('保存', 'Save'),
  'common.cancel':              bi('取消', 'Cancel'),
  'common.delete':              bi('删除', 'Delete'),
  'common.remove':              bi('移除', 'Remove'),
  'common.refresh':             bi('刷新', 'Refresh'),
  'common.loading':             bi('加载中…', 'Loading…'),
  'common.add':                 bi('添加', 'Add'),
  'common.run':                 bi('运行', 'Run'),
  'common.load':                bi('加载', 'Load'),
  'common.loaded':              bi('已加载', 'Loaded'),
  'common.saved':               bi('● 已保存', '● Saved'),
  'common.unsaved':             bi('● 未保存', '● Unsaved'),
  'common.inherit':             bi('— 继承基础配置 —', '— (inherit base) —'),
  'common.unset':               bi('— (未设置) —', '— (unset) —'),
  'common.default':             bi('默认', 'default'),
  'common.optional':            bi('（可选）', '(optional)'),

  // ─── Rename (click-to-edit the id badge of a provider / profile) ──
  'rename.title':               bi('重命名', 'Rename'),
  'rename.placeholder':         bi('输入新名称…', 'Enter new name…'),
  'rename.empty':               bi('名称不能为空', 'Name must not be empty'),
  'rename.duplicate':           bi('已存在同名', 'Name already exists'),
  'rename.unchanged':           bi('名称未变', 'Name unchanged'),

  // ─── Fetch models from provider API ─────────────────────
  'models.fetch.btn':          bi('从接口拉取模型', 'Fetch models from API'),
  'models.fetch.btn.busy':     bi('拉取中…', 'Fetching…'),
  'models.fetch.count':        bi('个模型', 'models'),
  'models.fetch.source':       bi('来源', 'Source'),
  'models.fetch.when':         bi('更新时间', 'Fetched'),
  'models.fetch.never':        bi('尚未拉取', 'Not yet fetched'),
  'models.fetch.error':        bi('拉取失败', 'Failed to fetch'),
  'models.fetch.warning':      bi('提示', 'Notice'),
  'models.fetch.placeholder':  bi('键入或选择模型…', 'Type or pick a model…'),
  'models.fetch.hint':         bi('来自 provider 的 ', 'Pulled from the provider '),
  'models.fetch.hint2':        bi(' 接口', ' endpoint'),
  'models.fetch.noprovider':   bi('请先选择一个 provider', 'Pick a provider first'),
  'models.fetch.models_for':   bi('模型候选（', 'Model candidates ('),
  'models.fetch.custom':       bi('— 自定义（手动输入）—', '— Custom (type manually) —'),
  'models.fetch.choose':       bi('— 请选择 —', '— Pick one —'),
  'models.fetch.models_for2':  bi('）', ')'),


  // ─── FileBar ───────────────────────────────────────────
  'filebar.load.title':         bi('打开任意 .toml 文件（作为当前 profile）', 'Open a config.toml (loads as the current working profile)'),
  'filebar.load.label':         bi('📂 打开…', '📂 Load…'),
  'filebar.save.title':         bi('保存到当前文件', 'Save to the current file'),
  'filebar.saveas.title':       bi('当前配置另存为新 profile 文件', 'Save current settings as a new profile file'),
  'filebar.saveas.label':       bi('💾 另存为…', '💾 Save As…'),
  'filebar.opendir.title':      bi('打开配置所在目录', 'Open config directory'),
  'filebar.opendir.label':      bi('📁 打开目录', '📁 Open Dir'),
  'filebar.path.tooltip.loaded':bi('当前加载的文件', 'Currently loaded file'),
  'filebar.path.tooltip.unset': bi('尚未加载文件 — 保存将落到默认 ~/.codex/config.toml', 'No file loaded — will save to default ~/.codex/config.toml'),
  'filebar.path.fallback':      bi('~/.codex/config.toml (默认)', '~/.codex/config.toml (default)'),

  // ─── Sidebar ───────────────────────────────────────────
  'sidebar.logo':               bi('Codex 配置', 'Codex Config'),
  'sidebar.footer.schema':      bi('📄 Schema', '📄 Schema'),
  'sidebar.footer.reference':   bi('📖 参考', '📖 Reference'),
  'nav.overview':               bi('总览', 'Overview'),
  'nav.overview.desc':          bi('配置概览', 'Configuration summary'),
  'nav.config':                 bi('配置', 'Config'),
  'nav.config.desc':            bi('顶层字段（model、instructions、sandbox…）', 'Top-level config fields (model, instructions, sandbox, …)'),
  'nav.model':                  bi('模型', 'Models'),
  'nav.model.desc':             bi('model_providers 映射', 'model_providers map'),
  'nav.profile':                bi('Profile Overlays', 'Profile Overlays'),
  'nav.profile.desc':           bi('当前 config.toml 内 [profiles.*] 段（schema 原生 in-file profile）', 'In-file [profiles.*] in the loaded config (schema-native in-file profiles)'),

  // ─── Overview ──────────────────────────────────────────
  'overview.title':             bi('配置总览', 'Configuration Overview'),
  'overview.desc':              bi('下方所有字段均来自 Codex 官方 schema', 'Every field below comes from the official Codex schema'),
  'overview.desc2':             bi('标记为', 'Fields marked'),
  'overview.desc3':             bi('passthrough', 'passthrough'),
  'overview.desc4':             bi('的字段会随读写保留，但暂未提供专门的编辑面板。', ' round-trip through the app but do not yet have a dedicated editor.'),
  'overview.current.label':     bi('当前加载', 'CURRENTLY LOADED'),
  'overview.current.icon':      bi('⚡', '⚡'),
  'overview.current.tag':       bi('profile', 'profile'),
  'overview.current.unloaded':  bi('~/.codex/config.toml (默认，尚未加载)', '~/.codex/config.toml (default, not yet loaded)'),
  'overview.current.loadbtn':   bi('📂 打开其它…', '📂 Load another…'),
  'overview.current.runbtn':    bi('▶ 运行当前', '▶ Run current'),
  'overview.section.core':      bi('核心', 'Core'),
  'overview.section.instr':     bi('指令', 'Instructions'),
  'overview.section.profiles':  bi('📂 Profiles（位于 ', '📂 Profiles (files in '),
  'overview.section.profiles2': bi('）', ')'),
  'overview.section.profiles3': bi('默认配置文件 ', 'Files are '),
  'overview.section.profiles4': bi('config.toml', 'config.toml'),
  'overview.section.profiles5': bi('（', ' (the '),
  'overview.section.profiles6': bi('默认', 'default'),
  'overview.section.profiles7': bi('），其它形如 ', ') and any '),
  'overview.section.profiles8': bi('&lt;name&gt;.config.toml', '&lt;name&gt;.config.toml'),
  'overview.section.profiles9': bi('。点 ', '. Pick one to load as the working config, or click '),
  'overview.section.profiles10':bi('▶ 运行', '▶ Run'),
  'overview.section.profiles11':bi(' 用它启动 codex CLI。', ' to launch the codex CLI with it.'),
  'overview.section.passthru':  bi('透传', 'Passthrough'),
  'overview.section.passthru2': bi('这些字段在 schema 中存在但暂未提供专门的编辑面板。可在右侧 TOML 预览中直接编辑 —— 你的修改会随保存保留。', 'These fields exist in the schema but we do not have a dedicated editor yet.  Edit the TOML preview on the right to change them — your changes are preserved on save.'),
  'overview.section.refs':      bi('参考', 'Reference'),
  'overview.empty.profiles':    bi('未找到任何 profile。', 'No profiles found.'),
  'overview.empty.profiles2':   bi('点 ', 'Click '),
  'overview.empty.profiles3':   bi('➕ 新建', '➕ New'),
  'overview.empty.profiles4':   bi(' 来创建一个。', ' to create one.'),
  'overview.card.model':        bi('模型', 'Model'),
  'overview.card.profile':      bi('Profile', 'Profile'),
  'overview.card.providers':    bi('Providers', 'Providers'),
  'overview.card.behaviour':    bi('行为', 'Behaviour'),
  'overview.run.ok':            bi('✓ 已在终端中启动：', '✓ Launched in terminal: '),
  'overview.run.ok2':           bi('', ''),
  'overview.run.ok3':           bi('', ''),
  'overview.run.fail':          bi('✗ 启动失败：', '✗ Failed: '),
  'overview.run.dialog.title':    bi('运行 Codex', 'Run Codex'),
  'overview.run.dialog.profile':  bi('Profile', 'Profile'),
  'overview.run.dialog.cwd':      bi('工作目录（codex 在此目录下执行）', 'Working directory (codex runs here)'),
  'overview.run.dialog.cwd.hint': bi('如需使用默认工作目录，点击 ✕ 清除。', 'Click ✕ to clear and use the default working directory.'),
  'overview.run.dialog.cwd.emptyhint': bi('当前为空 → codex 会从其默认工作目录启动。', 'Currently empty → codex will start from its default working dir.'),
  'overview.run.dialog.clear':     bi('清除（继承默认）', 'Clear (use default)'),
  'overview.run.dialog.confirm':  bi('运行', 'Run'),
  'overview.run.dialog.cancel':   bi('取消', 'Cancel'),
  'overview.run.dialog.preview':  bi('即将执行', 'Will run'),
  'overview.run.dialog.browse':   bi('选择目录…', 'Browse…'),
  'overview.run.dialog.repick':   bi('重新选择', 'Repick'),
  'overview.delete.confirm':    bi('确定要删除 profile "', 'Delete profile "'),
  'overview.delete.confirm2':   bi('" 吗？此操作不可撤销。', '"? This cannot be undone.'),
  'overview.delete.confirm.def':bi('确定要删除默认配置 (', 'Delete the default config ('),
  'overview.delete.confirm.def2':bi(') 吗？这是主配置，请确认。', ')? This is the main codex config — be sure before continuing.'),


  // ─── MCP ───────────────────────────────────────────
  'nav.mcp':                bi('MCP', 'MCP'),
  'nav.mcp.desc':           bi('管理 MCP servers', 'Manage MCP servers'),
  'mcp.title':              bi('MCP Servers', 'MCP Servers'),
  'mcp.desc':               bi('配置 codex 的 Model Context Protocol 服务器。每个 server 都有独立字段，详见', 'Configure codex Model Context Protocol servers. Each server has its own fields, see '),
  'mcp.desc2':              bi('。', '.'),
  'mcp.docslink':            bi('官方文档', 'official docs'),
  'mcp.add':                 bi('新增 server', 'Add server'),
  'mcp.empty':               bi('还没有任何 MCP server。', 'No MCP servers yet.'),
  'mcp.empty.hint':          bi('点上面的按钮新增一个。', 'Click the button above to add one.'),
  'mcp.enabled':             bi('启用', 'Enabled'),
  'mcp.remove':             bi('删除', 'Remove'),
  'mcp.command':             bi('启动命令', 'Command'),
  'mcp.url':                 bi('URL', 'URL'),
  'mcp.args':                bi('参数（每行一个）', 'Args (one per line)'),
  'mcp.args.hint':           bi('例如：-y\n--transport\nstdio', 'e.g.\n-y\n--transport\nstdio'),
  'mcp.cwd':                 bi('工作目录', 'Working dir'),
  'mcp.bearer_env':          bi('Bearer token 环境变量名', 'Bearer token env var name'),
  'mcp.env':                 bi('环境变量（KEY=value 格式，每行一条）', 'Env vars (KEY=value, one per line)'),
  'mcp.headers':             bi('HTTP headers（KEY=value，每行一条）', 'HTTP headers (KEY=value, one per line)'),
  'mcp.enabled_tools':       bi('启用的工具（tool 名，每行一个）', 'Enabled tools (one per line)'),
  'mcp.disabled_tools':      bi('禁用的工具（tool 名，每行一个）', 'Disabled tools (one per line)'),
  'mcp.tools.hint':          bi('tool 名（按 MCP 协议规范）', 'tool names (per MCP protocol)'),
  'mcp.startup_ms':         bi('启动超时 (ms)', 'Startup timeout (ms)'),
  'mcp.tool_timeout':        bi('工具超时 (s)', 'Tool timeout (s)'),
  'mcp.required':            bi('必需（缺失时启动失败）', 'Required (fail startup if missing)'),
  'mcp.parallel':            bi('支持并行 tool 调用', 'Supports parallel tool calls'),

  // ─── Workspace permissions ─────────────────────────────
  'nav.permissions':         bi('工作空间权限', 'Permissions'),
  'nav.permissions.desc':    bi('sandbox、env、命名权限 profile', 'sandbox, env, named profiles'),
  'permissions.title':       bi('工作空间权限', 'Workspace permissions'),
  'permissions.desc':        bi('sandbox 模式、environment 过滤、命名权限 profile。详见', 'sandbox mode, env filtering, named permission profiles. See '),
  'permissions.docslink':    bi('官方文档', 'official docs'),
  'permissions.section.core': bi('核心', 'Core'),
  'permissions.section.sww':  bi('Workspace-write 子配置', 'Workspace-write sub-config'),
  'permissions.section.sep':  bi('Shell 环境变量策略', 'Shell env policy'),
  'permissions.section.profiles': bi('命名权限 profile', 'Named permission profiles'),
  'permissions.sandbox_mode':  bi('Sandbox 模式', 'Sandbox mode'),
  'permissions.web_search':    bi('Web search', 'Web search'),
  'permissions.approval_policy': bi('审批策略', 'Approval policy'),
  'permissions.approval.granular': bi('Granular', 'Granular'),
  'permissions.default_permissions': bi('默认 permissions profile', 'Default permissions profile'),
  'permissions.sww.desc':     bi('仅在 sandbox_mode = workspace-write 时生效。控制可写目录、是否可联网、是否排除系统临时目录。', 'Applies only when sandbox_mode = workspace-write. Controls writable dirs, network access, and system tmpdir exclusions.'),
  'permissions.sww.network': bi('允许联网', 'Allow network'),
  'permissions.sww.exclude_slash_tmp': bi('排除 /tmp', 'Exclude /tmp'),
  'permissions.sww.exclude_tmpdir_env_var': bi('排除 ', 'Exclude '),
  'permissions.sww.writable_roots': bi('可写根目录（每行一个绝对路径）', 'Writable roots (one absolute path per line)'),
  'permissions.sww.writable_roots.hint': bi('/abs/path/1\n/abs/path/2', '/abs/path/1\n/abs/path/2'),
  'permissions.sep.desc':     bi('启动 shell-like 进程时如何过滤环境变量。', 'How to filter env vars when spawning shell-like processes.'),
  'permissions.sep.inherit':  bi('继承', 'Inherit'),
  'permissions.sep.ignore_default_excludes': bi('忽略默认排除', 'Ignore default excludes'),
  'permissions.sep.experimental_use_profile': bi('实验性：使用 profile', 'Experimental: use profile'),
  'permissions.sep.exclude': bi('排除（每行一个 regex）', 'Exclude (one regex per line)'),
  'permissions.sep.include_only': bi('仅包含（每行一个 regex）', 'Include only (one regex per line)'),
  'permissions.sep.regex.hint': bi('环境变量名 regex，例如 ^AWS_|^AZURE_', 'env-var name regex, e.g. ^AWS_|^AZURE_'),
  'permissions.sep.set':     bi('强制设置（KEY=value，每行一条）', 'Force-set vars (KEY=value, one per line)'),
  'permissions.profiles.desc': bi('通过 [permissions] 表定义可复用的权限 profile，并配合 default_permissions 应用。表里的字段 schema 暂未细化，用 JSON 编辑。', 'Reusable permission profiles via [permissions] table, applied via default_permissions. Inner fields are unconstrained by the schema — edit as JSON.'),
  'permissions.profiles.name.hint': bi('profile 名', 'profile name'),
  'permissions.profiles.add': bi('新增 profile', 'Add profile'),
  'permissions.profiles.remove': bi('删除', 'Remove'),
  'permissions.profiles.body.hint': bi('profile 体（JSON 格式；空 {} 也合法）。', 'profile body (JSON; empty {} is valid).'),
  'permissions.profiles.empty': bi('还没有任何命名 profile。', 'No named profiles yet.'),

  // ─── Config editor ─────────────────────────────────────
  'config.title':               bi('配置', 'Config'),
  'config.desc':                bi('来自官方 schema 的顶层字段。每个字段下方的 ', 'Top-level fields from the official Codex schema. Each field has a '),
  'config.desc2':               bi('注释（同时存在于 ', ' reference (also in '),
  'config.desc3':               bi('types/config.ts', 'types/config.ts'),
  'config.desc4':               bi('）对应 schema 路径。', '). Fields we do not model yet (e.g.'),
  'config.desc5':               bi(' 等）以 passthrough 形式保留 —— 随读写不会丢失。', ') are kept as passthrough JSON so they round-trip through load/save without loss.'),
  'config.section.model':       bi('模型', 'Model'),
  'config.section.model.desc':  bi('选择模型与 provider。', 'Choose the model and which provider to use.'),
  'config.section.profile':     bi('Profile', 'Profile'),
  'config.section.profile.desc':bi('从 ', 'Pick a named profile from the '),
  'config.section.profile.desc2':bi('profiles', 'profiles'),
  'config.section.profile.desc3':bi(' 映射中挑一个 profile 覆盖在基础配置之上。在 ', ' map to overlay on the base config. Managed on the '),
  'config.section.profile.desc4':bi('Profiles', 'Profiles'),
  'config.section.profile.desc5':bi(' 页管理。', ' page.'),
  'config.section.instr':       bi('指令', 'Instructions'),
  'config.section.behaviour':   bi('行为', 'Behaviour'),
  'config.section.endpoints':   bi('端点', 'Endpoints'),
  'config.label.model':         bi('model', 'model'),
  'config.label.model_provider':bi('model_provider', 'model_provider'),
  'config.label.profile':       bi('profile', 'profile'),
  'config.label.instructions':  bi('instructions', 'instructions'),
  'config.label.dev_instr':     bi('developer_instructions', 'developer_instructions'),
  'config.label.effort':        bi('model_reasoning_effort', 'model_reasoning_effort'),
  'config.label.summary':       bi('model_reasoning_summary', 'model_reasoning_summary'),
  'config.label.verbosity':     bi('model_verbosity', 'model_verbosity'),
  'config.label.tier':          bi('service_tier', 'service_tier'),
  'config.label.personality':   bi('personality', 'personality'),
  'config.label.sandbox':       bi('sandbox_mode', 'sandbox_mode'),
  'config.label.websearch':     bi('web_search', 'web_search'),
  'config.label.approval':      bi('approval_policy', 'approval_policy'),
  'config.label.chatgpt':       bi('chatgpt_base_url', 'chatgpt_base_url'),
  'config.label.openai':        bi('openai_base_url', 'openai_base_url'),
  'config.placeholder.effort':  bi('如 "low" / "medium" / "high"（与模型相关）', 'e.g. "low" / "medium" / "high" (model-specific)'),
  'config.placeholder.tier':    bi('如 "default" / "priority" / "flex"', 'e.g. "default" / "priority" / "flex"'),
  'config.placeholder.model':   bi('如 gpt-4o, claude-sonnet-4-20250514', 'e.g. gpt-4o, claude-sonnet-4-20250514'),
  'config.placeholder.chatgpt': bi('https://chatgpt.com/backend-api/', 'https://chatgpt.com/backend-api/'),
  'config.placeholder.openai':  bi('https://api.openai.com/v1', 'https://api.openai.com/v1'),
  'config.placeholder.instr':   bi('主系统指令', 'Primary system instructions'),
  'config.placeholder.dev_instr':bi('附加开发者指令', 'Additional developer instructions'),
  'config.provider.inherit':    bi('— (Codex 内置默认) —', '— (Codex built-in default) —'),
  'config.profile.inherit':     bi('— (无 profile，使用基础配置) —', '— (no profile, use base config) —'),
  'config.approval.granular':   bi('[ granular 对象 — 直接编辑原始 JSON ]', '[ granular object — edit raw JSON ]'),
  'config.hint.provider':       bi('Providers 在 ', 'Providers are managed on the '),
  'config.hint.provider2':      bi('模型', 'Models'),
  'config.hint.provider3':      bi(' 页管理。', ' page.'),

  // ─── Models editor ─────────────────────────────────────
  'models.title':               bi('Model Providers', 'Model Providers'),
  'models.desc':                bi('model_providers', 'model_providers'),
  'models.desc2':               bi(' 是 config.toml 的顶层字段。每个条目都是一个 ', ' is a top-level field of '),
  'models.desc3':               bi('ModelProviderInfo', 'ModelProviderInfo'),
  'models.desc4':               bi('，字段来源于官方 schema。在 ', ', with the fields below — all sourced from the official schema. Manage providers here, then pick the active one on the '),
  'models.desc5':               bi('配置', 'Config'),
  'models.desc6':               bi(' 页通过 model_provider 选择激活。', ' page via model_provider.'),
  'models.empty':               bi('还没有 provider。', 'No providers configured yet.'),
  'models.empty2':              bi('点 ', 'Click '),
  'models.empty3':              bi('➕ 添加 Provider', '+ Add Provider'),
  'models.empty4':              bi(' 来定义一个。', ' to define one.'),
  'models.section.identity':    bi('标识', 'Identity'),
  'models.section.connection':  bi('连接', 'Connection'),
  'models.section.toggles':     bi('开关', 'Toggles'),
  'models.section.numeric':     bi('数值调优（全部可选）', 'Numeric tunings (all optional)'),
  'models.section.models':      bi('模型列表（从接口拉取）', 'Models (fetch from API)'),
  'models.section.headers':     bi('请求头与查询参数', 'Headers & query params'),
  'models.headers.http':        bi('http_headers（字面量值）', 'http_headers (Literal headers (name → value))'),
  'models.headers.env_http':    bi('env_http_headers（值取自环境变量）', 'env_http_headers (Headers whose value comes from an env var (name → env-var-name))'),
  'models.headers.query':       bi('query_params（追加到 base_url）', 'query_params (Query params appended to base_url)'),
  'models.placeholder.name':    bi('OpenAI、Azure…', 'OpenAI, Azure…'),
  'models.placeholder.base':    bi('https://api.openai.com/v1', 'https://api.openai.com/v1'),
  'models.placeholder.envkey':  bi('OPENAI_API_KEY', 'OPENAI_API_KEY'),
  'models.placeholder.envinstr':bi('给用户的可选说明', 'Optional instructions for the user'),
  'models.placeholder.bearer':  bi('尽量避免；仅在编程化场景下使用', 'Avoid in favor of env_key (only for programmatic use)'),
  'models.wireapi.responses':   bi('responses（schema 当前唯一合法值）', 'responses (only valid value per schema)'),
  'models.toggle.requires':     bi('requires_openai_auth', 'requires_openai_auth'),
  'models.toggle.websearch':    bi('supports_standalone_web_search', 'supports_standalone_web_search'),
  'models.toggle.websockets':   bi('supports_websockets', 'supports_websockets'),

  // ─── Profiles editor ───────────────────────────────────
  'profiles.title':             bi('Profiles', 'Profiles'),
  'profiles.desc':              bi('ConfigProfile', 'ConfigProfile'),
  'profiles.desc2':             bi(' 是基础配置的命名覆盖层。在 ', ' is a named overlay of the base config. Pick the active one via the top-level '),
  'profiles.desc3':             bi('profile', 'profile'),
  'profiles.desc4':             bi(' 字段（', ' field on the '),
  'profiles.desc5':             bi('配置', 'Config'),
  'profiles.desc6':             bi(' 页）。下方字段对应 ', ' page).  Fields below mirror the '),
  'profiles.desc7':             bi('ConfigProfile', 'ConfigProfile'),
  'profiles.desc8':             bi(' schema 定义。', ' definition in the official schema.'),
  'profiles.empty':             bi('还没有 profile。', 'No profiles configured yet.'),
  'profiles.empty2':            bi('点 ', 'Click '),
  'profiles.empty3':            bi('➕ 添加 Profile', '+ Add Profile'),
  'profiles.empty4':            bi(' 来定义一个。', ' to define one.'),
  'profiles.section.model':    bi('模型与 provider', 'Model & provider'),
  'profiles.section.instr':     bi('指令', 'Instructions'),
  'profiles.section.behaviour': bi('模型行为', 'Model behaviour'),
  'profiles.section.endpoints': bi('端点', 'Endpoints'),

  // ─── TOML Preview ──────────────────────────────────────
  'preview.title':              bi('TOML 预览', 'TOML Preview'),
  'preview.copy':               bi('复制到剪贴板', 'Copy to clipboard'),
  'preview.toggle.validation':  bi('切换校验', 'Toggle validation'),
  'preview.allok':              bi('✅ 全部校验通过', '✅ All checks passed'),
  'preview.empty':              bi('# config.toml 预览\n# 在上方编辑配置即可生成\n\n[config]\nmode = "auto"\nmodel = ""\nauto_approve = []\n\n# 保存即可写盘', '# config.toml preview\n# Edit settings above to generate your configuration\n\n[config]\nmode = "auto"\nmodel = ""\nauto_approve = []\n\n# Save to write to disk'),
  // ─── Profile distinction (in-file vs file) ──────────────
  'overview.section.file_profiles':     bi('📁 File Profiles (CLI -p)', '📁 File Profiles (CLI -p)'),
  'overview.section.file_profiles.desc':bi('完整配置文件，路径形如 ', 'Complete config files at '),
  'overview.section.file_profiles.desc2':bi('。通过 ', '. Activated via '),
  'overview.section.file_profiles.desc3':bi('codex -p <name>', 'codex -p <name>'),
  'overview.section.file_profiles.desc4':bi(' 启动。', '.'),
  'overview.section.infile_profiles':   bi('📋 In-file Profile Overlays', '📋 In-file Profile Overlays'),
  'overview.section.infile_profiles.desc':bi('当前 config.toml 内的 ', 'Overlays defined in the '),
  'overview.section.infile_profiles.desc2':bi('[profiles.<name>]', '[profiles.<name>]'),
  'overview.section.infile_profiles.desc3':bi(' 段（schema 原生）。通过顶层 ', ' section of the loaded config (schema-native). Activated by the top-level '),
  'overview.section.infile_profiles.desc4':bi('profile', 'profile'),
  'overview.section.infile_profiles.desc5':bi(' 字段激活。', ' field.'),
  'overview.infile.empty':              bi('当前 config 里没有定义 in-file profile overlay。', 'No in-file profile overlays defined in the current config.'),
  'overview.infile.empty.hint':         bi('在 ', 'Open the '),
  'overview.infile.empty.hint2':        bi('Profile Overlays', 'Profile Overlays'),
  'overview.infile.empty.hint3':        bi(' 页添加。', ' page to add one.'),
  'overview.current.profile_field':     bi('In-file profile:', 'In-file profile:'),
  'overview.current.no_profile':       bi('—', '—'),
  'overview.how.title':                 bi('两种 profile 怎么配合？', 'How do the two profile kinds work together?'),
  'overview.how.t1':                    bi('File profile（', 'File profile ('),
  'overview.how.t2':                    bi('codex -p <name>', 'codex -p <name>'),
  'overview.how.t3':                    bi('）是一个完整的配置，layer 在 base 之上。', ') is a complete config that layers on top of the base.'),
  'overview.how.t4':                    bi('In-file profile（', 'In-file profile ('),
  'overview.how.t5':                    bi('顶层 profile + [profiles.*]', 'top-level profile + [profiles.*]'),
  'overview.how.t6':                    bi('）是 base 内的局部覆盖。', ') is a partial overlay inside the base config.'),
  'overview.how.t7':                    bi('两者', 'Both can'),
  'overview.how.t8':                    bi('可以共存', 'coexist'),
  'overview.how.t9':                    bi('，互不影响。', ' — they are independent.'),
  'overview.how.t10':                   bi('File profile 走 CLI 启动参数；in-file profile 由 config 文件内 ', 'File profile is consumed by the CLI flag; in-file profile is selected within the config file via '),
  'overview.how.t11':                   bi('profile', 'profile'),
  'overview.how.t12':                   bi(' 字段决定。', '.'),



  // ─── Profile Overlays page (in-file profiles) ──────────────
  'overlay.title':                 bi('Profile Overlays', 'Profile Overlays'),
  'overlay.subtitle':              bi('In-file profiles (schema [profiles.*])', 'In-file profiles (schema [profiles.*])'),
  'overlay.desc':                  bi('这些是 schema 原生的 ', 'These are schema-native '),
  'overlay.desc2':                 bi('[profiles.<name>]', '[profiles.<name>]'),
  'overlay.desc3':                 bi(' 段，存在于你当前加载的 config.toml 文件内 —— 与 file profile（', ' entries that live inside the currently loaded config.toml — distinct from file profiles ('),
  'overlay.desc4':                 bi('codex -p', 'codex -p'),
  'overlay.desc5':                 bi('）的独立文件机制不同。激活方式是设置顶层 ', ' separate file mechanism). Activate by setting the top-level '),
  'overlay.desc6':                 bi('profile', 'profile'),
  'overlay.desc7':                 bi(' 字段。', ' field.'),
  'overlay.empty.hint':            bi('没有 in-file overlay。点 ➕ 新建一个。', 'No in-file overlays. Click ➕ to add one.'),
  'overlay.editor.label':          bi('（in-file overlay）', '(in-file overlay)'),

  'overlay.empty.title':           bi('没有 in-file profile overlay', 'No in-file profile overlays'),
  'overlay.empty.action':          bi('点 ➕ 添加按钮创建一个。', 'Click the ➕ button to add one.'),};

/** Look up a translation key, falling back to the key itself if unknown. */
export function tFor(l: Lang, key: string): string {
  const fn = dict[key];
  if (!fn) return key;
  return fn(l);
}

/** Read current language synchronously (NOT reactive). */
export function currentLang(): Lang {
  let v: Lang = "zh";
  lang.subscribe((x) => (v = x))();
  return v;
}


