import type { TestConfig } from './schema/types';

export interface SaveResult {
  id: string;
  url: string;
  updatedAt: number;
  created: boolean;
}

export interface RemoteTest {
  id: string;
  title: string;
  config: TestConfig;
  updatedAt: number;
}

export interface MyTest {
  id: string;
  title: string;
  updated_at: number;
  submissions: number;
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; key?: string } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (options.key) headers.authorization = `Bearer ${options.key}`;

  const response = await fetch(path, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error((data as any)?.error ?? `请求失败（${response.status}）`);
  }
  return data as T;
}

export function publishTest(config: TestConfig, key: string, id?: string | null): Promise<SaveResult> {
  return request<SaveResult>('/api/tests', {
    method: 'POST',
    key,
    body: { config, id: id ?? null },
  });
}

export function fetchTest(id: string): Promise<RemoteTest> {
  return request<RemoteTest>(`/api/tests/${id}`);
}

export function submitAnswers(
  id: string,
  answers: Record<string, string>,
): Promise<{ ok: boolean; code: string; name: string; similarity: number }> {
  return request(`/api/tests/${id}/submissions`, { method: 'POST', body: { answers } });
}

export function fetchMyTests(key: string): Promise<{ tests: MyTest[] }> {
  return request<{ tests: MyTest[] }>('/api/me/tests', { key });
}

export interface StatsResponse {
  test: {
    id: string;
    title: string;
    updatedAt: number;
    questionCount: number;
    personalityCount: number;
  };
  total: number;
  truncated: boolean;
  codes: Array<{ code: string; name: string; count: number; percent: number }>;
  daily: Array<{ date: string; count: number }>;
  questions: Array<{
    id: string;
    text: string;
    answered: number;
    options: Array<{ id: string; text: string; count: number; percent: number }>;
  }>;
  recent: Array<{ createdAt: number; code: string; name: string; similarity: number }>;
}

export function fetchStats(id: string, key: string): Promise<StatsResponse> {
  return request<StatsResponse>(`/api/tests/${id}/stats`, { key });
}
