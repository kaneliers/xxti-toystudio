import type { TestConfig } from './types';

/**
 * 启动时检查配置有哪些问题。
 * error 会让答题结果算错，warn 只是体验或文案层面的建议。
 */
export interface Issue {
  level: 'error' | 'warn';
  message: string;
}

export function validateConfig(config: TestConfig): Issue[] {
  const issues: Issue[] = [];
  const { dimensions, questions, personalities, meta } = config;

  if (!meta.title.trim()) issues.push({ level: 'warn', message: '基本信息：测试名是空的，封面会没有标题。' });

  if (dimensions.length === 0) {
    issues.push({ level: 'error', message: '维度：至少要有一个维度，否则无法计分。' });
  }

  for (const d of dimensions) {
    if (!d.left.trim() || !d.right.trim()) {
      issues.push({ level: 'warn', message: `维度「${d.left || d.right || d.id}」有一端没填名字。` });
    }
  }

  if (questions.length === 0) {
    issues.push({ level: 'error', message: '题目：一道题都没有，答题页会是空的。' });
  }

  questions.forEach((q, qi) => {
    const label = `第 ${qi + 1} 题`;
    if (!q.text.trim()) issues.push({ level: 'warn', message: `${label}：题干是空的。` });
    if (q.options.length < 2) issues.push({ level: 'error', message: `${label}：至少要有 2 个选项。` });

    q.options.forEach((o, oi) => {
      if (!o.text.trim()) issues.push({ level: 'warn', message: `${label} 选项 ${oi + 1}：文字是空的。` });
      const touched = dimensions.some((d) => (o.bias[d.id] ?? 0) !== 0);
      if (!touched && dimensions.length > 0) {
        issues.push({
          level: 'warn',
          message: `${label} 选项 ${oi + 1}：没有偏向任何维度，选它不影响结果。`,
        });
      }
    });
  });

  if (personalities.length === 0) {
    issues.push({ level: 'error', message: '人格：一个结果都没有，答完题会没有结果页。' });
  }

  const seenCodes = new Set<string>();
  personalities.forEach((p, pi) => {
    const label = `人格 ${pi + 1}${p.name ? `（${p.name}）` : ''}`;
    if (!p.code.trim()) issues.push({ level: 'warn', message: `${label}：代码是空的。` });
    if (!p.name.trim()) issues.push({ level: 'warn', message: `${label}：名字是空的。` });
    const code = p.code.trim().toUpperCase();
    if (code && seenCodes.has(code)) {
      issues.push({ level: 'warn', message: `${label}：代码「${code}」和别的人格重复了。` });
    }
    seenCodes.add(code);

    const missing = dimensions.filter((d) => p.profile[d.id] === undefined);
    if (missing.length > 0) {
      issues.push({
        level: 'error',
        message: `${label}：缺少维度「${missing.map((d) => d.left || d.id).join('、')}」的设定。`,
      });
    }
  });

  if (personalities.length > 0 && personalities.length < 3) {
    issues.push({ level: 'warn', message: '人格：只设了 1-2 个结果，测出来基本没有区分度。' });
  }

  return issues;
}

export function hasBlockingIssue(issues: Issue[]): boolean {
  return issues.some((i) => i.level === 'error');
}
