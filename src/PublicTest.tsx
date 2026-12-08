import { useEffect, useState } from 'react';
import { fetchTest, submitAnswers } from './api';
import { RuntimeShell } from './runtime/RuntimeShell';
import type { TestConfig } from './schema/types';

/**
 * 答题者看到的页面：/t/短码
 * 配置从云端拉取，答案提交回云端。
 */
export function PublicTest({ id }: { id: string }) {
  const [config, setConfig] = useState<TestConfig | null>(null);
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading');
  const [message, setMessage] = useState('');
  const [reportState, setReportState] = useState<'idle' | 'ok' | 'failed'>('idle');

  useEffect(() => {
    let alive = true;
    fetchTest(id)
      .then((remote) => {
        if (!alive) return;
        setConfig(remote.config);
        document.title = remote.title || remote.config.meta.title || '人格测试';
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (!alive) return;
        setMessage(error instanceof Error ? error.message : '打不开这个测试');
        setStatus('error');
      });
    return () => {
      alive = false;
    };
  }, [id]);

  if (status === 'loading') {
    return (
      <div className="public-shell">
        <div className="public-note">正在打开测试…</div>
      </div>
    );
  }

  if (status === 'error' || !config) {
    return (
      <div className="public-shell">
        <div className="public-note public-note--error">{message || '打不开这个测试'}</div>
      </div>
    );
  }

  return (
    <div className="public-shell">
      <div className="public-frame">
        <RuntimeShell
          config={config}
          onComplete={(payload) => {
            submitAnswers(id, payload.answers)
              .then(() => setReportState('ok'))
              .catch(() => setReportState('failed'));
          }}
        />
      </div>
      {reportState === 'failed' && (
        <div className="public-toast">结果没能上传，可能网络不好，不影响你自己看结果</div>
      )}
    </div>
  );
}
