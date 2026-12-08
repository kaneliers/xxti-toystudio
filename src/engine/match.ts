import type { Personality, TestConfig } from '../schema/types';
import { clamp } from './score';

export interface PersonalityMatch {
  personality: Personality;
  /** 0..1，1 表示完全吻合 */
  similarity: number;
}

/**
 * 把答题者的维度位置和每个人格的典型位置比对，取最接近的几个。
 *
 * 用「归一化后的平均距离」而不是余弦相似度：答题者各维度都在中间时，
 * 余弦会因为向量接近零而失去分辨力，平均距离不会。
 */
export function matchPersonalities(
  config: TestConfig,
  positions: Record<string, number>,
): PersonalityMatch[] {
  const dims = config.dimensions;
  if (dims.length === 0) {
    return config.personalities.map((p) => ({ personality: p, similarity: 1 }));
  }

  const userVector = dims.map((d) => (positions[d.id] ?? 50) / 50 - 1);

  return config.personalities
    .map((personality) => {
      let sum = 0;
      dims.forEach((d, i) => {
        const target = (personality.profile[d.id] ?? 50) / 50 - 1;
        sum += Math.abs(userVector[i] - target);
      });
      const meanDistance = sum / dims.length;
      return { personality, similarity: clamp(1 - meanDistance / 2, 0, 1) };
    })
    .sort((a, b) => b.similarity - a.similarity);
}
