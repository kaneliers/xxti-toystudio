import { useState } from 'react';
import { uid, type Personality, type TestConfig } from '../schema/types';
import { Field, Range, TextArea, TextInput } from './ui';

export function PersonalityEditor({
  config,
  onChange,
}: {
  config: TestConfig;
  onChange: (next: TestConfig) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(config.personalities[0]?.id ?? null);

  function setPersonalities(next: Personality[]) {
    onChange({ ...config, personalities: next });
  }

  function patch(id: string, updater: (personality: Personality) => Personality) {
    setPersonalities(config.personalities.map((p) => (p.id === id ? updater(p) : p)));
  }

  function add() {
    const profile: Record<string, number> = {};
    for (const d of config.dimensions) profile[d.id] = 50;
    const personality: Personality = {
      id: uid('p'),
      code: '',
      name: '',
      tagline: '',
      description: '',
      profile,
    };
    setPersonalities([...config.personalities, personality]);
    setOpenId(personality.id);
  }

  return (
    <div className="stack">
      <p className="hint-block">
        每个结果是答题者可能测出的「人格」。滑杆表示这个人格在每个维度上偏哪一端，
        答完题后程序会算出最接近的那一个。
      </p>

      {config.personalities.map((p, pi) => {
        const open = openId === p.id;
        return (
          <div className={`card${open ? ' is-open' : ''}`} key={p.id}>
            <button
              className="card__head"
              type="button"
              onClick={() => setOpenId(open ? null : p.id)}
            >
              <span className="card__index">{pi + 1}</span>
              <span className="card__title">
                {p.code && <strong>{p.code}</strong>} {p.name || '（还没起名）'}
              </span>
              <span className="card__meta">{p.description ? `${p.description.length} 字` : '未写解读'}</span>
            </button>

            {open && (
              <div className="card__body">
                <div className="grid-2">
                  <Field label="结果代码" hint="显示在结果页最上方，例如 CTRL">
                    <TextInput
                      value={p.code}
                      onChange={(code) =>
                        patch(p.id, (item) => ({ ...item, code: code.toUpperCase() }))
                      }
                      placeholder="GO-GO"
                    />
                  </Field>
                  <Field label="人格名字">
                    <TextInput
                      value={p.name}
                      onChange={(name) => patch(p.id, (item) => ({ ...item, name }))}
                      placeholder="冲就完了"
                    />
                  </Field>
                </div>

                <Field label="一句话钩子" hint="引号里的那句，越具体越好传播">
                  <TextInput
                    value={p.tagline}
                    onChange={(tagline) => patch(p.id, (item) => ({ ...item, tagline }))}
                    placeholder="先跳下去，落地姿势以后再想。"
                  />
                </Field>

                <Field label="长文解读">
                  <TextArea
                    value={p.description}
                    rows={4}
                    onChange={(description) => patch(p.id, (item) => ({ ...item, description }))}
                    placeholder="200 字左右，说清这个人格的特点和一个真实的坑"
                  />
                </Field>

                {config.dimensions.length > 0 && (
                  <div className="profile-list">
                    <div className="field__label">这个人格在维度上的位置</div>
                    {config.dimensions.map((d) => (
                      <div className="profile-row" key={d.id}>
                        <span className="profile-row__label" title={`${d.left} / ${d.right}`}>
                          {d.left || '左'} / {d.right || '右'}
                        </span>
                        <Range
                          value={p.profile[d.id] ?? 50}
                          onChange={(value) =>
                            patch(p.id, (item) => ({
                              ...item,
                              profile: { ...item.profile, [d.id]: value },
                            }))
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}

                <div className="card__actions">
                  <button
                    className="btn btn--sm btn--danger"
                    onClick={() => setPersonalities(config.personalities.filter((x) => x.id !== p.id))}
                  >
                    删除这个结果
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}

      <button className="btn btn--dashed" onClick={add}>
        + 添加人格结果
      </button>
    </div>
  );
}
