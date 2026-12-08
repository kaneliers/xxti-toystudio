import type { TestConfig } from '../schema/types';

export function Quiz({
  config,
  answers,
  index,
  onChoose,
  onBack,
}: {
  config: TestConfig;
  answers: Record<string, string>;
  index: number;
  onChoose: (optionId: string) => void;
  onBack: () => void;
}) {
  const total = config.questions.length;
  const question = config.questions[index];
  if (!question) {
    return (
      <div className="rt-quiz">
        <p className="rt-muted">这道题不存在，返回上一步。</p>
        <button className="rt-btn" onClick={onBack}>
          返回
        </button>
      </div>
    );
  }

  const chosen = answers[question.id];
  const progress = total > 0 ? ((index + 1) / total) * 100 : 0;

  return (
    <div className="rt-quiz">
      <div className="rt-quiz__meta">
        <span>
          第 {index + 1} / {total} 题
        </span>
        <button className="rt-link" onClick={onBack} disabled={index === 0}>
          上一题
        </button>
      </div>
      <div className="rt-progress">
        <span className="rt-progress__bar" style={{ width: `${progress}%` }} />
      </div>

      <h2 className="rt-quiz__text">{question.text || '（题干还没写）'}</h2>

      <div className="rt-options">
        {question.options.map((option) => (
          <button
            key={option.id}
            className={`rt-option${chosen === option.id ? ' is-chosen' : ''}`}
            onClick={() => onChoose(option.id)}
          >
            {option.text || '（选项还没写）'}
          </button>
        ))}
      </div>
    </div>
  );
}
