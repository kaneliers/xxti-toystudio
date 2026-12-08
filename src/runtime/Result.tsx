import { useEffect, useMemo, useRef } from 'react';
import type { TestConfig } from '../schema/types';
import { scoreAnswers } from '../engine/score';
import { matchPersonalities } from '../engine/match';

export interface CompletionPayload {
  answers: Record<string, string>;
  positions: Record<string, number>;
  code: string;
  name: string;
  similarity: number;
}

export function Result({
  config,
  answers,
  onRestart,
  onComplete,
}: {
  config: TestConfig;
  answers: Record<string, string>;
  onRestart: () => void;
  onComplete?: (payload: CompletionPayload) => void;
}) {
  const score = useMemo(() => scoreAnswers(config, answers), [config, answers]);
  const matches = useMemo(() => matchPersonalities(config, score.positions), [config, score]);
  const top = matches[0];
  const reported = useRef(false);

  useEffect(() => {
    if (!top || !onComplete || reported.current) return;
    reported.current = true;
    onComplete({
      answers,
      positions: score.positions,
      code: top.personality.code,
      name: top.personality.name,
      similarity: top.similarity,
    });
  }, [top, onComplete, answers, score.positions]);

  if (!top) {
    return (
      <div className="rt-result">
        <p className="rt-muted">还没有人格结果，去编辑器里加一个。</p>
        <button className="rt-btn" onClick={onRestart}>
          重新开始
        </button>
      </div>
    );
  }

  const percent = Math.round(top.similarity * 100);

  return (
    <div className="rt-result">
      <div className="rt-result__code">{top.personality.code || '—'}</div>
      <h1 className="rt-result__name">{top.personality.name}</h1>
      {top.personality.tagline && <p className="rt-result__tagline">“{top.personality.tagline}”</p>}
      <div className="rt-result__match">匹配度 {percent}%</div>

      {top.personality.description && (
        <p className="rt-result__desc">{top.personality.description}</p>
      )}

      <div className="rt-dims">
        {config.dimensions.map((d) => {
          const position = score.positions[d.id] ?? 50;
          return (
            <div className="rt-dim" key={d.id}>
              <div className="rt-dim__labels">
                <span>{d.left}</span>
                <span>{d.right}</span>
              </div>
              <div className="rt-dim__track">
                <span className="rt-dim__dot" style={{ left: `${position}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {matches.length > 1 && (
        <div className="rt-rank">
          <div className="rt-rank__title">你也挺像</div>
          {matches.slice(1, 4).map((m) => (
            <div className="rt-rank__row" key={m.personality.id}>
              <span>{m.personality.name}</span>
              <span className="rt-muted">{Math.round(m.similarity * 100)}%</span>
            </div>
          ))}
        </div>
      )}

      <button className="rt-btn" onClick={onRestart}>
        重新开始
      </button>
    </div>
  );
}
