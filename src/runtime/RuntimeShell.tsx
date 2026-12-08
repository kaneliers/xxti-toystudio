import { useState } from 'react';
import type { TestConfig } from '../schema/types';
import { Intro } from './Intro';
import { Quiz } from './Quiz';
import { Result, type CompletionPayload } from './Result';
import { themeStyle } from './theme';

type Stage = 'intro' | 'quiz' | 'result';

export function RuntimeShell({
  config,
  onComplete,
}: {
  config: TestConfig;
  onComplete?: (payload: CompletionPayload) => void;
}) {
  const [stage, setStage] = useState<Stage>('intro');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);

  const total = config.questions.length;

  function start() {
    setAnswers({});
    setIndex(0);
    setStage('quiz');
  }

  function choose(optionId: string) {
    const question = config.questions[index];
    if (!question) return;
    const next = { ...answers, [question.id]: optionId };
    setAnswers(next);
    if (index + 1 >= total) setStage('result');
    else setIndex(index + 1);
  }

  function back() {
    if (index === 0) setStage('intro');
    else setIndex(index - 1);
  }

  return (
    <div className="rt" style={themeStyle(config.meta)}>
      <div className="rt__scroll">
        <div className="rt__inner">
          {stage === 'intro' && (
            <Intro meta={config.meta} total={total} onStart={start} />
          )}
          {stage === 'quiz' && (
            <Quiz
              config={config}
              answers={answers}
              index={index}
              onChoose={choose}
              onBack={back}
            />
          )}
          {stage === 'result' && (
            <Result
              config={config}
              answers={answers}
              onRestart={start}
              onComplete={onComplete}
            />
          )}
        </div>
      </div>
      {config.meta.footer && <div className="rt__footer">{config.meta.footer}</div>}
    </div>
  );
}
