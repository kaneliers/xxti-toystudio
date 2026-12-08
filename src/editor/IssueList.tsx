import type { Issue } from '../schema/validate';

export function IssueList({ issues }: { issues: Issue[] }) {
  if (issues.length === 0) {
    return (
      <div className="ok-block">
        配置完整，没有发现需要处理的问题。
        <br />
        可以去右边预览答题流程了。
      </div>
    );
  }

  const errors = issues.filter((i) => i.level === 'error');
  const warns = issues.filter((i) => i.level === 'warn');

  return (
    <div className="stack">
      {errors.length > 0 && (
        <div className="stack">
          <div className="field__label">必须修（{errors.length}）</div>
          {errors.map((issue, i) => (
            <div className="issue issue--error" key={`e${i}`}>
              <span className="issue__dot">!</span>
              <span>{issue.message}</span>
            </div>
          ))}
        </div>
      )}

      {warns.length > 0 && (
        <div className="stack">
          <div className="field__label">建议改（{warns.length}）</div>
          {warns.map((issue, i) => (
            <div className="issue issue--warn" key={`w${i}`}>
              <span className="issue__dot">·</span>
              <span>{issue.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
