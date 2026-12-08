import { uid, type Dimension } from '../schema/types';
import { Field, TextInput } from './ui';

export function DimensionEditor({
  dimensions,
  onChange,
}: {
  dimensions: Dimension[];
  onChange: (next: Dimension[]) => void;
}) {
  function update(id: string, patch: Partial<Dimension>) {
    onChange(dimensions.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }

  function add() {
    onChange([...dimensions, { id: uid('d'), left: '', right: '' }]);
  }

  function remove(id: string) {
    onChange(dimensions.filter((d) => d.id !== id));
  }

  return (
    <div className="stack">
      <p className="hint-block">
        一个维度就是一根轴，两端各有一个名字。例如「先动手 / 先想清楚」。
        维度数量不限，通常 2–4 个就够。
      </p>

      {dimensions.map((d, i) => (
        <div className="card is-open" key={d.id}>
          <div className="card__head card__head--plain">
            <span className="card__index">{i + 1}</span>
            <span className="card__title">
              {d.left || '未命名'} <span className="muted">↔</span> {d.right || '未命名'}
            </span>
            <button className="btn btn--sm btn--danger" onClick={() => remove(d.id)}>
              删除
            </button>
          </div>
          <div className="card__body">
            <div className="grid-2">
              <Field label="左端名称">
                <TextInput value={d.left} onChange={(left) => update(d.id, { left })} placeholder="先动手" />
              </Field>
              <Field label="右端名称">
                <TextInput value={d.right} onChange={(right) => update(d.id, { right })} placeholder="先想清楚" />
              </Field>
            </div>
          </div>
        </div>
      ))}

      <button className="btn btn--dashed" onClick={add}>
        + 添加维度
      </button>
    </div>
  );
}
