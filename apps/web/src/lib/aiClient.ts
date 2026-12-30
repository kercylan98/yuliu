/**
 * Strictly Local-Only BYOK (Bring Your Own Key) LLM Client.
 *
 * SECURITY & PRIVACY INVARIANTS:
 * 1. Stored ONLY in dedicated localStorage key `yuliu_local_ai_config_v1`.
 * 2. NEVER included in `.yuliu` exports, share links, or PostgreSQL cloud sync.
 * 3. Calls user-configured OpenAI-compatible endpoints directly from the browser.
 */

export type AiProviderPresetId =
  | 'deepseek'
  | 'siliconflow'
  | 'qwen'
  | 'zhipu'
  | 'moonshot'
  | 'openai'
  | 'openrouter'
  | 'ollama'
  | 'custom';

export interface AiProviderPreset {
  id: AiProviderPresetId;
  label: string;
  baseUrl: string;
  defaultModel: string;
  suggestedModels: string[];
  requiresKey: boolean;
  hint: string;
}

export const AI_PROVIDER_PRESETS: AiProviderPreset[] = [
  {
    id: 'deepseek',
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    suggestedModels: ['deepseek-chat', 'deepseek-reasoner'],
    requiresKey: true,
    hint: '性价比极高，支持浏览器直连',
  },
  {
    id: 'siliconflow',
    label: '硅基流动',
    baseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'deepseek-ai/DeepSeek-V3',
    suggestedModels: [
      'deepseek-ai/DeepSeek-V3',
      'Qwen/Qwen2.5-72B-Instruct',
      'Pro/deepseek-ai/DeepSeek-R1',
    ],
    requiresKey: true,
    hint: '国内多模型聚合，免费额度友好',
  },
  {
    id: 'qwen',
    label: '通义千问',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen-plus',
    suggestedModels: ['qwen-plus', 'qwen-max', 'qwen-turbo'],
    requiresKey: true,
    hint: '阿里云 DashScope OpenAI 兼容接口',
  },
  {
    id: 'zhipu',
    label: '智谱 GLM',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    defaultModel: 'glm-4-plus',
    suggestedModels: ['glm-4-plus', 'glm-4-air', 'glm-4-flash'],
    requiresKey: true,
    hint: 'glm-4-flash 响应极快',
  },
  {
    id: 'moonshot',
    label: 'Moonshot Kimi',
    baseUrl: 'https://api.moonshot.cn/v1',
    defaultModel: 'moonshot-v1-32k',
    suggestedModels: ['moonshot-v1-32k', 'moonshot-v1-8k'],
    requiresKey: true,
    hint: '长上下文中文理解优秀',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    suggestedModels: ['gpt-4o-mini', 'gpt-4o', 'o4-mini'],
    requiresKey: true,
    hint: '官方 OpenAI 接口',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'google/gemini-2.5-flash',
    suggestedModels: [
      'google/gemini-2.5-flash',
      'anthropic/claude-sonnet-4',
      'deepseek/deepseek-chat-v3-0324',
    ],
    requiresKey: true,
    hint: '海外全模型统一入口',
  },
  {
    id: 'ollama',
    label: '本地 Ollama',
    baseUrl: 'http://127.0.0.1:11434/v1',
    defaultModel: 'qwen2.5:14b',
    suggestedModels: ['qwen2.5:14b', 'deepseek-r1:8b', 'llama3.1:8b'],
    requiresKey: false,
    hint: '100% 离线零出网（需设置 OLLAMA_ORIGINS=*）',
  },
  {
    id: 'custom',
    label: '自定义兼容',
    baseUrl: '',
    defaultModel: '',
    suggestedModels: [],
    requiresKey: true,
    hint: '任意 OpenAI /v1/chat/completions 兼容服务',
  },
];

export interface LocalAiConfig {
  presetId: AiProviderPresetId;
  baseUrl: string;
  model: string;
  apiKey: string;
  temperature: number;
  maskSensitiveNotes: boolean;
}

const LOCAL_AI_CONFIG_KEY = 'yuliu_local_ai_config_v1';

export const DEFAULT_LOCAL_AI_CONFIG: LocalAiConfig = {
  presetId: 'deepseek',
  baseUrl: 'https://api.deepseek.com/v1',
  model: 'deepseek-chat',
  apiKey: '',
  temperature: 0.4,
  maskSensitiveNotes: true,
};

export function loadLocalAiConfig(): LocalAiConfig {
  try {
    const raw = localStorage.getItem(LOCAL_AI_CONFIG_KEY);
    if (!raw) return DEFAULT_LOCAL_AI_CONFIG;
    return { ...DEFAULT_LOCAL_AI_CONFIG, ...(JSON.parse(raw) as Partial<LocalAiConfig>) };
  } catch {
    return DEFAULT_LOCAL_AI_CONFIG;
  }
}

export function saveLocalAiConfig(config: LocalAiConfig): void {
  try {
    localStorage.setItem(LOCAL_AI_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // ignore quota errors
  }
}

export function clearLocalAiConfig(): void {
  try {
    localStorage.removeItem(LOCAL_AI_CONFIG_KEY);
  } catch {
    // ignore
  }
}

export function isLocalAiConfigured(cfg: LocalAiConfig): boolean {
  const preset = AI_PROVIDER_PRESETS.find((p) => p.id === cfg.presetId);
  const needsKey = preset ? preset.requiresKey : true;
  if (!cfg.baseUrl.trim() || !cfg.model.trim()) return false;
  if (needsKey && !cfg.apiKey.trim()) return false;
  return true;
}

export function resolveChatCompletionsUrl(rawBaseUrl: string): string {
  const clean = rawBaseUrl.trim().replace(/\/+$/, '');
  if (!clean) return '';
  if (/\/chat\/completions$/i.test(clean)) return clean;
  if (/\/v\d+(?:alpha|beta)?$/i.test(clean) || /\/compatible-mode\/v1$/i.test(clean)) {
    return `${clean}/chat/completions`;
  }
  return `${clean}/v1/chat/completions`;
}

export interface ChatTurnMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface StreamChatCallbacks {
  onDelta: (fullContent: string, fullReasoning: string) => void;
  signal?: AbortSignal;
}

function buildAuthHeaders(cfg: LocalAiConfig): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const key = cfg.apiKey.trim();
  if (key) {
    headers.Authorization = `Bearer ${key}`;
  }
  if (cfg.baseUrl.includes('openrouter.ai')) {
    headers['HTTP-Referer'] = typeof window !== 'undefined' ? window.location.origin : 'https://yuliu.anywhere.ltd';
    headers['X-Title'] = 'Yuliu Cashflow Copilot';
  }
  return headers;
}

export async function testLocalAiConnection(
  cfg: LocalAiConfig,
): Promise<{ ok: true; latencyMs: number; replyPreview: string } | { ok: false; error: string }> {
  const url = resolveChatCompletionsUrl(cfg.baseUrl);
  if (!url) return { ok: false, error: '请先填写 API Base URL' };
  if (!cfg.model.trim()) return { ok: false, error: '请先填写模型名称' };

  const t0 = performance.now();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 18000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: buildAuthHeaders(cfg),
      signal: controller.signal,
      body: JSON.stringify({
        model: cfg.model.trim(),
        messages: [{ role: 'user', content: 'Reply with OK only.' }],
        max_tokens: 12,
        temperature: 0,
        stream: false,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        ok: false,
        error: `HTTP ${res.status}：${errText.slice(0, 160) || res.statusText}`,
      };
    }
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string; reasoning_content?: string } }>;
    };
    const reply =
      json.choices?.[0]?.message?.content?.trim() ||
      json.choices?.[0]?.message?.reasoning_content?.trim() ||
      'OK';
    return {
      ok: true,
      latencyMs: Math.round(performance.now() - t0),
      replyPreview: reply.slice(0, 40),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Failed to fetch') || msg.includes('NetworkError') || msg.includes('Load failed')) {
      return {
        ok: false,
        error: '浏览器直连被拦截（可能是跨域 CORS 限制或网络不可达）。请确认该服务支持浏览器 CORS，本地 Ollama 需设置 OLLAMA_ORIGINS=*。',
      };
    }
    if (msg.includes('aborted')) {
      return { ok: false, error: '连接超时（18秒），请检查接口地址与网络' };
    }
    return { ok: false, error: msg };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function streamLocalAiChat(
  cfg: LocalAiConfig,
  messages: ChatTurnMessage[],
  callbacks: StreamChatCallbacks,
): Promise<{ content: string; reasoning: string }> {
  const url = resolveChatCompletionsUrl(cfg.baseUrl);
  if (!url) throw new Error('未配置 API Base URL');

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: buildAuthHeaders(cfg),
      signal: callbacks.signal,
      body: JSON.stringify({
        model: cfg.model.trim(),
        messages,
        temperature: cfg.temperature,
        stream: true,
      }),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
      throw new Error(
        '浏览器直连模型失败（CORS 跨域限制或网络不通）。请更换支持浏览器直连的接口（如 DeepSeek / 硅基流动 / 通义千问 / OpenRouter）或为本地 Ollama 开启 OLLAMA_ORIGINS=*。',
      );
    }
    throw err;
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`模型返回 HTTP ${res.status}：${errText.slice(0, 220) || res.statusText}`);
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('text/event-stream') && !res.body) {
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string; reasoning_content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content ?? '';
    const reasoning = json.choices?.[0]?.message?.reasoning_content ?? '';
    callbacks.onDelta(content, reasoning);
    return { content, reasoning };
  }

  // Handle non-streaming JSON response even if stream:true was requested by proxy
  if (contentType.includes('application/json')) {
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string; reasoning_content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content ?? '';
    const reasoning = json.choices?.[0]?.message?.reasoning_content ?? '';
    callbacks.onDelta(content, reasoning);
    return { content, reasoning };
  }

  const reader = res.body!.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let content = '';
  let reasoning = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || !line.startsWith('data:')) continue;
      const dataStr = line.slice(5).trim();
      if (dataStr === '[DONE]') continue;
      try {
        const parsed = JSON.parse(dataStr) as {
          choices?: Array<{
            delta?: { content?: string | null; reasoning_content?: string | null };
            message?: { content?: string | null };
          }>;
        };
        const delta = parsed.choices?.[0]?.delta;
        if (delta?.reasoning_content) {
          reasoning += delta.reasoning_content;
        }
        if (delta?.content) {
          content += delta.content;
        } else if (parsed.choices?.[0]?.message?.content && !content) {
          content = parsed.choices[0].message.content;
        }
        callbacks.onDelta(content, reasoning);
      } catch {
        // Ignore partial chunk JSON lines
      }
    }
  }

  return { content, reasoning };
}
