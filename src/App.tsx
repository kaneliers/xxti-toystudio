import { useEffect, useMemo, useRef, useState } from 'react';
import type { Dimension, TestConfig } from './schema/types';
import { demoConfig } from './schema/demo';
import { hasBlockingIssue, validateConfig } from './schema/validate';
import { downloadJson, loadProject, readJsonFile, saveProject } from './storage';
import { loadPublishedId } from './creatorKey';
import { PublishDialog } from './editor/PublishDialog';
import { RuntimeShell } from './runtime/RuntimeShell';
import { MetaEditor } from './editor/MetaEditor';
import { DimensionEditor } from './editor/DimensionEditor';
import { QuestionEditor } from './editor/QuestionEditor';
import { PersonalityEditor } from './editor/PersonalityEditor';
import { IssueList } from './editor/IssueList';

type Tab = 'meta' | 'dimension' | 'question' | 'personality' | 'check';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'meta', label: '基本信息' },
  { id: 'dimension', label: '维度' },
  { id: 'question', label: '题目' },
  { id: 'personality', label: '人格' },
  { id: 'check', label: '检查' },
];

const TAB_SUBTITLE: Record<Tab, string> = {
  meta: '封面上的标题、介绍和配色',
  dimension: '一个维度就是一根轴，两端各有一个名字',
  question: '题干和选项，每个选项只需要标出它偏哪一端',
  personality: '答题者可能测出的结果，以及每个结果的文案',
  check: '自动检查配置有没有会导致结果算错的地方',
};

export default function App() {
  const [config, setConfig] = useState<TestConfig>(() => loadProject() ?? demoConfig());
  const [tab, setTab] = useState<Tab>('meta');
  const [savedAt, setSavedAt] = useState('');
  const [previewKey, setPreviewKey] = useState(0);
  const [showPreview, setShowPreview] = useState(true);
  const [toast, setToast] = useState('');
  const [showPublish, setShowPublish] = useState(false);
  const [publishedId] = useState<string | null>(() => loadPublishedId());
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      saveProject(config);
      setSavedAt(new Date().toLocaleTimeString('zh-CN', { hour12: false }));
    }, 400);
    return () => clearTimeout(timer);
  }, [config]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const issues = useMemo(() => validateConfig(config), [config]);
  const errorCount = issues.filter((i) => i.level === 'error').length;

  const counts: Record<Tab, string> = {
    meta: '',
    dimension: String(config.dimensions.length),
    question: String(config.questions.length),
    personality: String(config.personalities.length),
    check: errorCount > 0 ? `${errorCount} 个错` : issues.length > 0 ? String(issues.length) : '通过',
  };

  function updateDimensions(dimensions: Dimension[]) {
    setConfig((prev) => ({
      ...prev,
      dimensions,
      personalities: prev.personalities.map((p) => {
        const profile = { ...p.profile };
        for (const d of dimensions) if (profile[d.id] === undefined) profile[d.id] = 50;
        return { ...p, profile };
      }),
    }));
  }

  async function handleImport(file: File) {
    try {
      const next = await readJsonFile(file);
      setConfig(next);
      setToast('已导入配置，当前内容被替换');
    } catch (err) {
      setToast(err instanceof Error ? err.message : '导入失败，文件格式不对');
    }
  }

  function handleReset() {
    if (!window.confirm('这会清空当前所有内容，换回自带的示例测试。确定吗？')) return;
    setConfig(demoConfig());
    setToast('已恢复示例内容');
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__brand">
          XXTI <span>编辑器</span>
        </div>
        <div className="topbar__status">{savedAt ? `已自动保存 ${savedAt}` : '编辑内容会自动保存在这台电脑上'}</div>
        <div className="topbar__spacer" />

        <div className="topbar__actions">
          <button className="btn btn--sm" onClick={() => setPreviewKey((k) => k + 1)}>
            重开预览
          </button>
          <button
            className="btn btn--sm"
            onClick={() => setShowPreview((v) => !v)}
            title="在小屏上可以关掉预览，编辑区会更宽"
          >
            {showPreview ? '隐藏预览' : '显示预览'}
          </button>
          <button className="btn btn--sm" onClick={() => fileRef.current?.click()}>
            导入 JSON
          </button>
          <button className="btn btn--sm" onClick={() => downloadJson(config)}>
            导出 JSON
          </button>
          <button
            className="btn btn--sm btn--primary"
            onClick={() => setShowPublish(true)}
            title="发布到网址，答题结果会自动记录下来"
          >
            {publishedId ? '更新发布' : '发布'}
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleImport(file);
            e.target.value = '';
          }}
        />
      </header>

      <div className={`body${showPreview ? '' : ' body--no-preview'}`}>
        <nav className="nav">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`nav__item${tab === t.id ? ' is-active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              <span>{t.label}</span>
              {counts[t.id] && <span className="nav__count">{counts[t.id]}</span>}
            </button>
          ))}

          <div style={{ flex: 1 }} />
          <button className="nav__item" onClick={handleReset}>
            <span className="muted">恢复示例内容</span>
          </button>
        </nav>

        <main className="work">
          <div className="work__head">
            <h1 className="work__title">{TABS.find((t) => t.id === tab)?.label}</h1>
            <span className="work__sub">{TAB_SUBTITLE[tab]}</span>
          </div>

          {tab === 'meta' && (
            <MetaEditor
              meta={config.meta}
              onChange={(patch) => setConfig({ ...config, meta: { ...config.meta, ...patch } })}
            />
          )}
          {tab === 'dimension' && (
            <DimensionEditor dimensions={config.dimensions} onChange={updateDimensions} />
          )}
          {tab === 'question' && <QuestionEditor config={config} onChange={setConfig} />}
          {tab === 'personality' && <PersonalityEditor config={config} onChange={setConfig} />}
          {tab === 'check' && <IssueList issues={issues} />}
        </main>

        {showPreview && (
          <aside className="preview">
            <div className="phone">
              <div className="phone__screen">
                <RuntimeShell key={previewKey} config={config} />
              </div>
            </div>
          </aside>
        )}
      </div>

      {showPublish && (
        <PublishDialog
          config={config}
          blocked={hasBlockingIssue(issues)}
          onClose={() => setShowPublish(false)}
          onNotify={setToast}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
