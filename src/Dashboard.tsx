import { useCallback, useEffect, useState } from 'react';
import { fetchStats, type StatsResponse } from './api';
import { isCreatorKey, loadCreatorKey, saveCreatorKey, shareUrl } from './creatorKey';

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString('zh-CN', { hour12: false });
}

/**
 * 统计后台：/d/短码
 * 需要创作者密钥，只存本地浏览器。
 */
export function Dashboard({ id }: { id: string }) {
  const [key, setKey] = useState<string | null>(() => loadCreatorKey());
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [keyInput, setKeyInput] = useState('');
  const [copied, setCopied] = useState('');

  const load = useCallback(
    async (activeKey: string) => {
      setLoading(true);
      setMessage('');
      try {
        const data = await fetchStats(id, activeKey);
        setStats(data);
        document.title = `统计 · ${data.test.title || id}`;
      } catch (error) {
        setMessage(error instanceof Error ? error.message : '加载失败');
      } finally {
        setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    if (key) void load(key);
  }, [key, load]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(''), 2200);
    return () => clearTimeout(timer);
  }, [copied]);

  function applyKey() {
    const value = keyInput.trim().toLowerCase();
    if (!isCreatorKey(value)) {
      setMessage('密钥格式不对：应该是 32 位十六进制字符');
      return;
    }
    saveCreatorKey(value);
    setKey(value);
    setKeyInput('');
    setStats(null);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl(id));
      setCopied('链接已复制');
    } catch {
      setCopied('复制失败，请手动选中复制');
    }
  }

  return (
    <div className="dash">
      <header className="dash__head">
        <div>
          <a className="dash__back" href="/">
            ← 回到编辑器
          </a>
          <h1 className="dash__title">{stats ? stats.test.title || '未命名测试' : '答题统计'}</h1>
          <div className="dash__sub">
            /t/{id}
            {stats ? ` · ${stats.test.questionCount} 道题 · ${stats.test.personalityCount} 种人格` : ''}
          </div>
        </div>
        <div className="dash__actions">
          <button className="btn btn--sm" onClick={copyLink}>
            复制答题链接
          </button>
          <a className="btn btn--sm" href={shareUrl(id)} target="_blank" rel="noreferrer">
            打开答题页
          </a>
          <button className="btn btn--sm" onClick={() => key && load(key)} disabled={loading || !key}>
            {loading ? '刷新中…' : '刷新'}
          </button>
        </div>
      </header>

      <div className="dash__body">
        {message && (
          <div className="issue issue--error" style={{ marginBottom: 16 }}>
            <span className="issue__dot">!</span>
            <span>{message}</span>
          </div>
        )}

        {!key && (
          <div className="dash__keypanel">
            <div className="field__label">查看统计需要创作者密钥</div>
            <p className="field__hint">
              密钥是发布时生成的那串 32 位字符。在编辑器发布弹窗点「显示」可以复制，
              粘贴到这里就能在这台电脑上看统计。
            </p>
            <div className="modal__row">
              <input
                className="input input--mono"
                placeholder="粘贴 32 位密钥"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
              />
              <button className="btn btn--primary" onClick={applyKey}>
                查看统计
              </button>
            </div>
          </div>
        )}

        {key && message.includes('密钥') && (
          <div className="dash__keypanel">
            <div className="field__label">换一把密钥</div>
            <div className="modal__row">
              <input
                className="input input--mono"
                placeholder="粘贴 32 位密钥"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
              />
              <button className="btn" onClick={applyKey}>
                用这把密钥
              </button>
            </div>
          </div>
        )}

        {stats && (
          <>
            <div className="dash__cards">
              <div className="stat-card">
                <div className="stat-card__label">答题人数</div>
                <div className="stat-card__value">{stats.total}</div>
              </div>
              <div className="stat-card">
                <div className="stat-card__label">出现最多的人格</div>
                <div className="stat-card__value stat-card__value--small">
                  {stats.codes[0] ? stats.codes[0].name || stats.codes[0].code : '—'}
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-card__label">最近一次答题</div>
                <div className="stat-card__value stat-card__value--small">
                  {stats.recent[0] ? formatTime(stats.recent[0].createdAt) : '还没有'}
                </div>
              </div>
            </div>

            {stats.truncated && (
              <div className="issue issue--warn" style={{ marginBottom: 16 }}>
                <span className="issue__dot">·</span>
                <span>
                  答题人数超过 5000，逐题分布和趋势只统计了最近 5000 份，人格分布是全量的。
                </span>
              </div>
            )}

            {stats.total === 0 ? (
              <div className="dash__empty">
                还没有人答题。把链接发出去，回来点「刷新」就能看到数据。
              </div>
            ) : (
              <>
                <section className="panel">
                  <h2 className="panel__title">人格分布</h2>
                  <div className="bar-list">
                    {stats.codes.map((code) => (
                      <div className="bar-row" key={`${code.code}-${code.name}`}>
                        <div className="bar-row__head">
                          <span className="bar-row__name">
                            {code.code && <b>{code.code}</b>} {code.name}
                          </span>
                          <span className="muted">
                            {code.count} 人 · {percent(code.percent)}
                          </span>
                        </div>
                        <div className="bar">
                          <span className="bar__fill" style={{ width: percent(code.percent) }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {stats.daily.length > 0 && (
                  <section className="panel">
                    <h2 className="panel__title">最近 14 天答题量</h2>
                    <div className="spark">
                      {stats.daily.map((day) => {
                        const max = Math.max(...stats.daily.map((d) => d.count), 1);
                        return (
                          <div className="spark__col" key={day.date} title={`${day.date}：${day.count} 人`}>
                            <div className="spark__bar-wrap">
                              <div
                                className="spark__bar"
                                style={{ height: `${Math.max(4, (day.count / max) * 100)}%` }}
                              />
                            </div>
                            <div className="spark__count">{day.count}</div>
                            <div className="spark__date">{day.date.slice(5)}</div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                <section className="panel">
                  <h2 className="panel__title">每道题的选择分布</h2>
                  <div className="stack">
                    {stats.questions.map((question, index) => (
                      <div className="q-block" key={question.id}>
                        <div className="q-block__title">
                          {index + 1}. {question.text || '（未填题干）'}
                          <span className="muted"> {question.answered} 份答案</span>
                        </div>
                        {question.options.map((option) => (
                          <div className="q-option" key={option.id}>
                            <div className="q-option__text">{option.text || '（未填选项）'}</div>
                            <div className="bar bar--thin">
                              <span
                                className="bar__fill bar__fill--alt"
                                style={{ width: percent(option.percent) }}
                              />
                            </div>
                            <div className="q-option__num">
                              {option.count} · {percent(option.percent)}
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </section>

                <section className="panel">
                  <h2 className="panel__title">最近 20 次答题</h2>
                  <div className="recent">
                    <div className="recent__row recent__row--head">
                      <span>时间</span>
                      <span>结果</span>
                      <span>匹配度</span>
                    </div>
                    {stats.recent.map((item, index) => (
                      <div className="recent__row" key={`${item.createdAt}-${index}`}>
                        <span className="muted">{formatTime(item.createdAt)}</span>
                        <span>
                          {item.code && <b>{item.code}</b>} {item.name}
                        </span>
                        <span className="muted">{percent(item.similarity)}</span>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}
          </>
        )}

        {loading && !stats && <div className="dash__empty">正在读取统计…</div>}
      </div>

      {copied && <div className="toast">{copied}</div>}
    </div>
  );
}
