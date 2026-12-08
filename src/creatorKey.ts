const KEY_STORAGE = 'xxti-toystudio:v1:creator-key';
const PUBLISHED_STORAGE = 'xxti-toystudio:v1:published-id';

export function isCreatorKey(value: string): boolean {
  return /^[a-f0-9]{32}$/i.test(value.trim());
}

export function loadCreatorKey(): string | null {
  try {
    const value = localStorage.getItem(KEY_STORAGE);
    return value && isCreatorKey(value) ? value.toLowerCase() : null;
  } catch {
    return null;
  }
}

export function newCreatorKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** 第一次发布时自动生成一把密钥，存在浏览器里 */
export function ensureCreatorKey(): { key: string; created: boolean } {
  const existing = loadCreatorKey();
  if (existing) return { key: existing, created: false };
  const key = newCreatorKey();
  saveCreatorKey(key);
  return { key, created: true };
}

export function saveCreatorKey(key: string): boolean {
  if (!isCreatorKey(key)) return false;
  try {
    localStorage.setItem(KEY_STORAGE, key.trim().toLowerCase());
    return true;
  } catch {
    return false;
  }
}

export function loadPublishedId(): string | null {
  try {
    return localStorage.getItem(PUBLISHED_STORAGE);
  } catch {
    return null;
  }
}

export function savePublishedId(id: string | null): void {
  try {
    if (id) localStorage.setItem(PUBLISHED_STORAGE, id);
    else localStorage.removeItem(PUBLISHED_STORAGE);
  } catch {
    // 存不进去不影响发布本身
  }
}

export function shareUrl(id: string): string {
  return `${window.location.origin}/t/${id}`;
}
