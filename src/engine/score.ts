import type { TestConfig } from '../schema/types';

export interface ScoreResult {
  /** 维度 id -> 0..100 的位置，0 极左、100 极右 */
  positions: Record<string, number>;
  /** 维度 id -> 原始累加分，只在调试时看 */
  raw: Record<string, number>;
  answered: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * 把答案换算成每个维度上的位置。
 *
 * 做法：每道题选中选项的偏向值累加，再除以这道维度理论上可能拿到的最极端的分数，
 * 得到一个 -1..1 的比例，最后映射到 0..100。
 *
 * 这样即使某个维度只在少数题目里出现，也不会被稀释成一条直线。
 */
export function scoreAnswers(
  config: TestConfig,
  answers: Record<string, string>,
): ScoreResult {
  const raw: Record<string, number> = {};
  const denom: Record<string, number> = {};
  for (const d of config.dimensions) {
    raw[d.id] = 0;
    denom[d.id] = 0;
  }

  for (const q of config.questions) {
    const chosenId = answers[q.id];
    if (!chosenId) continue;
    const chosen = q.options.find((o) => o.id === chosenId);
    if (!chosen) continue;

    for (const d of config.dimensions) {
      raw[d.id] += chosen.bias[d.id] ?? 0;
      let peak = 0;
      for (const o of q.options) peak = Math.max(peak, Math.abs(o.bias[d.id] ?? 0));
      denom[d.id] += peak;
    }
  }

  const positions: Record<string, number> = {};
  for (const d of config.dimensions) {
    const ratio = denom[d.id] > 0 ? raw[d.id] / denom[d.id] : 0;
    positions[d.id] = clamp(50 + 50 * ratio, 0, 100);
  }

  return { positions, raw, answered: Object.keys(answers).length };
}
