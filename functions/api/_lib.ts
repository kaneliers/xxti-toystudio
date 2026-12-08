/**
 * 接口层的公共工具。
 * 注意：functions/ 目录不打进前端包，只在服务端运行。
 */

export interface Env {
  DB: any;
}

export const MAX_CONFIG_BYTES = 200 * 1024;

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

export function fail(message: string, status = 400): Response {
  return json({ error: message }, status);
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** 创作者密钥：32 位十六进制，放在 Authorization: Bearer 里 */
export function readCreatorKey(request: Request): string | null {
  const header = request.headers.get('authorization') || '';
  const matched = header.match(/^Bearer\s+([a-f0-9]{32})$/i);
  return matched ? matched[1].toLowerCase() : null;
}

const ID_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';

export function newTestId(length = 8): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes)
    .map((b) => ID_ALPHABET[b % ID_ALPHABET.length])
    .join('');
}

export function isTestId(value: string): boolean {
  return /^[a-z0-9]{6,16}$/.test(value);
}

export interface ConfigCheck {
  ok: boolean;
  error?: string;
}

/** 只做防崩检查，不校验文案质量 —— 文案问题是编辑器里的事 */
export function checkConfig(config: any): ConfigCheck {
  if (!config || typeof config !== 'object') return { ok: false, error: '缺少配置内容' };
  if (config.version !== 1) return { ok: false, error: '配置版本不对，需要 version: 1' };
  if (!config.meta || typeof config.meta !== 'object') return { ok: false, error: '缺少基本信息' };
  if (!Array.isArray(config.dimensions) || config.dimensions.length === 0) {
    return { ok: false, error: '至少要有一个维度' };
  }
  if (!Array.isArray(config.questions) || config.questions.length === 0) {
    return { ok: false, error: '至少要有一道题' };
  }
  if (!Array.isArray(config.personalities) || config.personalities.length === 0) {
    return { ok: false, error: '至少要有一个结果人格' };
  }
  for (const q of config.questions) {
    if (!q || typeof q.id !== 'string' || !Array.isArray(q.options) || q.options.length < 2) {
      return { ok: false, error: '有题目的选项少于 2 个' };
    }
  }
  return { ok: true };
}
