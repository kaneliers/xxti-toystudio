import type { CSSProperties } from 'react';
import type { TestMeta } from '../schema/types';

function luminance(hex: string): number {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

/**
 * 把主题配色翻译成 CSS 变量。深浅背景自动切换文字颜色，
 * 这样即使你朋友选了深色背景，字也不会消失。
 */
export function themeStyle(meta: TestMeta): CSSProperties {
  const dark = luminance(meta.bg) < 0.5;
  const vars: Record<string, string> = {
    '--rt-accent': meta.accent,
    '--rt-bg': meta.bg,
    '--rt-radius': `${meta.radius}px`,
    '--rt-fg': dark ? '#f4f5fb' : '#16181f',
    '--rt-muted': dark ? 'rgba(244,245,251,0.62)' : 'rgba(22,24,31,0.56)',
    '--rt-card': dark ? 'rgba(255,255,255,0.06)' : '#ffffff',
    '--rt-border': dark ? 'rgba(255,255,255,0.14)' : 'rgba(22,24,31,0.10)',
  };
  return vars as unknown as CSSProperties;
}
