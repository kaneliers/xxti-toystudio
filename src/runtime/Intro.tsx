import type { TestMeta } from '../schema/types';

export function Intro({
  meta,
  total,
  onStart,
}: {
  meta: TestMeta;
  total: number;
  onStart: () => void;
}) {
  return (
    <div className="rt-intro">
      <div className="rt-intro__eyebrow">人格测试</div>
      <h1 className="rt-intro__title">{meta.title || '未命名测试'}</h1>
      {meta.subtitle && <p className="rt-intro__subtitle">{meta.subtitle}</p>}
      {meta.intro && <p className="rt-intro__intro">{meta.intro}</p>}
      <button className="rt-btn rt-btn--primary" onClick={onStart} disabled={total === 0}>
        {meta.startLabel || '开始答题'}
      </button>
      <div className="rt-intro__hint">
        {total === 0 ? '还没有题目，去编辑器里加几道。' : `共 ${total} 道题，大概 2 分钟`}
      </div>
    </div>
  );
}
