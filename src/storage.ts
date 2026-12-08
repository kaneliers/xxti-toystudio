import type { TestConfig } from './schema/types';

const STORAGE_KEY = 'xxti-toystudio:v1:project';

export function loadProject(): TestConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TestConfig;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.questions)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveProject(config: TestConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // 浏览器存储满了或被禁用，编辑中的内容不丢，只是刷新后会回到上次保存的状态
  }
}

export function downloadJson(config: TestConfig): void {
  const safeTitle = (config.meta.title || 'xxti').replace(/[\\/:*?"<>|]/g, '_').slice(0, 40);
  const blob = new Blob([JSON.stringify(config, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeTitle}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function readJsonFile(file: File): Promise<TestConfig> {
  const text = await file.text();
  const parsed = JSON.parse(text) as TestConfig;
  if (!parsed || parsed.version !== 1) {
    throw new Error('这个文件不是 XXTI 编辑器导出的配置（缺少 version: 1）');
  }
  if (!Array.isArray(parsed.dimensions) || !Array.isArray(parsed.questions) || !Array.isArray(parsed.personalities)) {
    throw new Error('文件内容不完整，缺少 dimensions / questions / personalities');
  }
  return parsed;
}
