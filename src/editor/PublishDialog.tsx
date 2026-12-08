import { useEffect, useState } from 'react';
import type { TestConfig } from '../schema/types';
import { fetchMyTests, publishTest, type MyTest } from '../api';
import {
  ensureCreatorKey,
  isCreatorKey,
  loadCreatorKey,
  loadPublishedId,
  saveCreatorKey,
  savePublishedId,
  shareUrl,
} from '../creatorKey';

export function PublishDialog({
  config,
  blocked,
  onClose,
  onNotify,
}: {
  config: TestConfig;
  blocked: boolean;
  onClose: () => void;
  onNotify: (message: string) => void;
}) {
  const [key, setKey] = useState<string | null>(() => loadCreatorKey());
  const [publishedId, setPublishedId] = useState<string | null>(() => loadPublishedId());
  const [url, setUrl] = useState<string>(() => {
    const id = loadPublishedId();
    return id ? shareUrl(id) : '';
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mine, setMine] = useState<MyTest[]>([]);
  const [keyInput, setKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    if (!key) return;
    let alive = true;
    fetchMyTests(key)
      .then((result) => {
        if (alive) setMine(result.tests);
      })
      .catch(() => {
        /* 列表拉不到不影响发布 */
      });
    return () => {
      alive = false;
    };
  }, [key]);

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`${label}已复制`);
    } catch {
      onNotify('复制失败，请手动选中复制');
    }
  }

  async function handlePublish() {
    if (blocked) return;
    setBusy(true);
    setError('');
    try {
      const { key: activeKey } = ensureCreatorKey();
      setKey(activeKey);
      const result = await publishTest(config, activeKey, publishedId);
      setPublishedId(result.id);
      savePublishedId(result.id);
      setUrl(shareUrl(result.id));
      onNotify(result.created ? '发布成功，链接可以发出去了' : '线上版本已更新');
      const list = await fetchMyTests(activeKey).catch(() => null);
      if (list) setMine(list.tests);
    } catch (e) {
      setError(e instanceof Error ? e.message : '发布失败');
    } finally {
      setBusy(false);
    }
  }

  function handleImportKey() {
    const value = keyInput.trim().toLowerCase();
    if (!isCreatorKey(value)) {
      setError('密钥格式不对：应该是 32 位十六进制字符');
      return;
    }
    saveCreatorKey(value);
    setKey(value);
    setKeyInput('');
    setError('');
    onNotify('已切换到这把密钥，重新发布即可接管对应测试');
  }

  const maskedKey = key ? `${key.slice(0, 6)}…${key.slice(-6)}` : '还没有密钥';

  return (
    <div className="modal" onClick={onClose}>
      <div className="modal__card" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <div>
            <div className="modal__title">发布到网址</div>
            <div className="modal__sub">发布后可发给任何人答题，答案会自动记录下来</div>
          </div>
          <button className="btn btn--sm" onClick={onClose}>
            关闭
          </button>
        </div>

        <div className="modal__body">
          {blocked && (
            <div className="issue issue--error">
              <span className="issue__dot">!</span>
              <span>配置里还有必须修的错误，去「检查」页处理后再发布。</span>
            </div>
          )}

          <div className="kv">
            <span className="kv__label">创作者密钥</span>
            <span className="kv__value mono">{maskedKey}</span>
            <button className="btn btn--sm" onClick={() => setShowKey((v) => !v)}>
              {showKey ? '隐藏' : '显示'}
            </button>
            {key && (
              <button className="btn btn--sm" onClick={() => copy(key, '密钥')}>
                复制
              </button>
            )}
          </div>
          {showKey && key && <div className="mono-box">{key}</div>}

          <div className="modal__row">
            <button
              className="btn btn--primary"
              onClick={handlePublish}
              disabled={busy || blocked}
            >
              {busy ? '发布中…' : publishedId ? '更新已发布的测试' : '发布'}
            </button>
            {publishedId && <span className="muted">当前测试：{publishedId}</span>}
          </div>

          {error && (
            <div className="issue issue--error">
              <span className="issue__dot">!</span>
              <span>{error}</span>
            </div>
          )}

          {url && (
            <div className="publish-result">
              <div className="field__label">答题链接</div>
              <div className="mono-box">{url}</div>
              <div className="modal__row">
                <button className="btn btn--sm" onClick={() => copy(url, '链接')}>
                  复制链接
                </button>
                <a className="btn btn--sm" href={url} target="_blank" rel="noreferrer">
                  打开看看
                </a>
                <a
                  className="btn btn--sm"
                  href={`${window.location.origin}/d/${publishedId ?? ''}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  查看统计
                </a>
              </div>
            </div>
          )}

          {mine.length > 0 && (
            <div className="publish-list">
              <div className="field__label">这把密钥发布过的测试</div>
              {mine.map((item) => (
                <div className="test-row" key={item.id}>
                  <span className="test-row__title">{item.title || '未命名测试'}</span>
                  <span className="muted">{item.submissions} 人答过</span>
                  <button
                    className="btn btn--sm"
                    onClick={() => copy(shareUrl(item.id), '链接')}
                  >
                    复制链接
                  </button>
                  <a
                    className="btn btn--sm"
                    href={`${window.location.origin}/d/${item.id}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    统计
                  </a>
                </div>
              ))}
            </div>
          )}

          <details className="modal__details">
            <summary>换一把密钥 / 让另一台电脑接管</summary>
            <p className="field__hint">
              把另一台电脑上「显示」出来的密钥粘贴到这里，就能在那台电脑上更新同一个测试。
              密钥等于管理权限，别发给答题的人。
            </p>
            <div className="modal__row">
              <input
                className="input input--mono"
                placeholder="粘贴 32 位密钥"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
              />
              <button className="btn btn--sm" onClick={handleImportKey}>
                使用这把密钥
              </button>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
