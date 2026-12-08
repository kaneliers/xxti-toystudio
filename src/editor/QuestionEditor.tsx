import { useState } from 'react';
import {
  BIAS_LABEL,
  BIAS_STEPS,
  uid,
  type Question,
  type QuestionOption,
  type TestConfig,
} from '../schema/types';
import { Field, Segmented } from './ui';

const BIAS_SYMBOL: Record<number, string> = {
  [-2]: '«',
  [-1]: '‹',
  [0]: '·',
  [1]: '›',
  [2]: '»',
};

function emptyOption(): QuestionOption {
  return { id: uid('o'), text: '', bias: {} };
}

export function QuestionEditor({
  config,
  onChange,
}: {
  config: TestConfig;
  onChange: (next: TestConfig) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(config.questions[0]?.id ?? null);

  function setQuestions(questions: Question[]) {
    onChange({ ...config, questions });
  }

  function patchQuestion(id: string, updater: (question: Question) => Question) {
    setQuestions(config.questions.map((q) => (q.id === id ? updater(q) : q)));
  }

  function patchOption(questionId: string, optionId: string, patch: Partial<QuestionOption>) {
    patchQuestion(questionId, (q) => ({
      ...q,
      options: q.options.map((o) => (o.id === optionId ? { ...o, ...patch } : o)),
    }));
  }

  function addQuestion() {
    const question: Question = {
      id: uid('q'),
      text: '',
      options: [emptyOption(), emptyOption(), emptyOption()],
    };
    setQuestions([...config.questions, question]);
    setOpenId(question.id);
  }

  function removeQuestion(id: string) {
    setQuestions(config.questions.filter((q) => q.id !== id));
  }

  function moveQuestion(index: number, delta: number) {
    const next = [...config.questions];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setQuestions(next);
  }

  return (
    <div className="stack">
      <p className="hint-block">
        每个选项只需要回答一件事：它更偏哪一端。选「·」表示这个选项不区分任何维度。
      </p>

      {config.questions.map((q, qi) => {
        const open = openId === q.id;
        return (
          <div className={`card${open ? ' is-open' : ''}`} key={q.id}>
            <button
              className="card__head"
              onClick={() => setOpenId(open ? null : q.id)}
              type="button"
            >
              <span className="card__index">{qi + 1}</span>
              <span className="card__title">{q.text || '（还没写题干）'}</span>
              <span className="card__meta">{q.options.length} 个选项</span>
            </button>

            {open && (
              <div className="card__body">
                <Field label="题干">
                  <textarea
                    className="textarea"
                    rows={2}
                    value={q.text}
                    placeholder="例如：接到一个从没做过的任务，你的第一反应是？"
                    onChange={(e) =>
                      patchQuestion(q.id, (item) => ({ ...item, text: e.target.value }))
                    }
                  />
                </Field>

                {q.options.map((o, oi) => (
                  <div className="option-block" key={o.id}>
                    <div className="option-block__head">
                      <span className="option-block__tag">选项 {oi + 1}</span>
                      <button
                        className="btn btn--sm btn--danger"
                        onClick={() =>
                          patchQuestion(q.id, (item) => ({
                            ...item,
                            options: item.options.filter((x) => x.id !== o.id),
                          }))
                        }
                        disabled={q.options.length <= 2}
                        title={q.options.length <= 2 ? '至少保留 2 个选项' : '删除这个选项'}
                      >
                        删除
                      </button>
                    </div>

                    <input
                      className="input"
                      value={o.text}
                      placeholder="选项文字"
                      onChange={(e) => patchOption(q.id, o.id, { text: e.target.value })}
                    />

                    {config.dimensions.length > 0 && (
                      <div className="bias-list">
                        {config.dimensions.map((d) => (
                          <div className="bias-row" key={d.id}>
                            <span className="bias-row__label" title={`${d.left} / ${d.right}`}>
                              {d.left || '左'} / {d.right || '右'}
                            </span>
                            <Segmented
                              value={o.bias[d.id] ?? 0}
                              options={BIAS_STEPS.map((step) => ({
                                value: step,
                                label: BIAS_SYMBOL[step],
                                title: BIAS_LABEL[step],
                              }))}
                              onChange={(value) =>
                                patchOption(q.id, o.id, {
                                  bias: { ...o.bias, [d.id]: value },
                                })
                              }
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                <div className="card__actions">
                  <button
                    className="btn btn--sm"
                    onClick={() =>
                      patchQuestion(q.id, (item) => ({
                        ...item,
                        options: [...item.options, emptyOption()],
                      }))
                    }
                  >
                    + 加选项
                  </button>
                  <button
                    className="btn btn--sm"
                    onClick={() => moveQuestion(qi, -1)}
                    disabled={qi === 0}
                  >
                    上移
                  </button>
                  <button
                    className="btn btn--sm"
                    onClick={() => moveQuestion(qi, 1)}
                    disabled={qi === config.questions.length - 1}
                  >
                    下移
                  </button>
                  <button className="btn btn--sm btn--danger" onClick={() => removeQuestion(q.id)}>
                    删除此题
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}

      <button className="btn btn--dashed" onClick={addQuestion}>
        + 添加题目
      </button>
    </div>
  );
}
