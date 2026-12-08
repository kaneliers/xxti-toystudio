/**
 * 配置的「合同」：编辑器和答题页都只认这里定义的字段。
 * 以后要加字段（比如分享图、题目分组），只改这个文件和 validate.ts。
 */

export interface TestMeta {
  /** 测试名，显示在封面和浏览器标题 */
  title: string;
  /** 副标题，一句话 */
  subtitle: string;
  /** 封面上的介绍段落 */
  intro: string;
  /** 开始按钮上的文字 */
  startLabel: string;
  /** 主色，十六进制 */
  accent: string;
  /** 页面背景色，十六进制 */
  bg: string;
  /** 圆角大小，单位 px */
  radius: number;
  /** 页脚小字，留空则不显示 */
  footer: string;
}

/** 一个维度就是一根轴，两端各有一个名字 */
export interface Dimension {
  id: string;
  /** 左端名称，例如「先动手」 */
  left: string;
  /** 右端名称，例如「先想清楚」 */
  right: string;
}

/**
 * 单个选项对某个维度的偏向强度：
 * -2 强烈偏左，-1 稍微偏左，0 中性，1 稍微偏右，2 强烈偏右。
 * 编辑器用分段按钮选，不需要用户填数字。
 */
export type Bias = -2 | -1 | 0 | 1 | 2;

export interface QuestionOption {
  id: string;
  text: string;
  /** 维度 id -> 偏向强度，缺省视为 0 */
  bias: Record<string, number>;
}

export interface Question {
  id: string;
  text: string;
  options: QuestionOption[];
}

export interface Personality {
  id: string;
  /** 结果代码，例如 CTRL、ACT-1 */
  code: string;
  name: string;
  /** 一句话钩子 */
  tagline: string;
  /** 长文解读 */
  description: string;
  /** 维度 id -> 0..100 的典型位置，0 极左、100 极右、50 居中 */
  profile: Record<string, number>;
}

export interface TestConfig {
  version: 1;
  meta: TestMeta;
  dimensions: Dimension[];
  questions: Question[];
  personalities: Personality[];
}

export const BIAS_STEPS: Bias[] = [-2, -1, 0, 1, 2];

export const BIAS_LABEL: Record<Bias, string> = {
  [-2]: '强烈偏左',
  [-1]: '稍微偏左',
  [0]: '中性 / 无关',
  [1]: '稍微偏右',
  [2]: '强烈偏右',
};

export function uid(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}
