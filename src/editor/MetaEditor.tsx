import type { TestMeta } from '../schema/types';
import { ColorInput, Field, Range, TextArea, TextInput } from './ui';

export function MetaEditor({
  meta,
  onChange,
}: {
  meta: TestMeta;
  onChange: (patch: Partial<TestMeta>) => void;
}) {
  return (
    <div className="stack">
      <Field label="测试名" hint="显示在封面最上方，也是导出的文件名">
        <TextInput
          value={meta.title}
          onChange={(title) => onChange({ title })}
          placeholder="例如：XXTI 人格测试"
        />
      </Field>

      <Field label="副标题">
        <TextInput
          value={meta.subtitle}
          onChange={(subtitle) => onChange({ subtitle })}
          placeholder="一句话说明这是什么"
        />
      </Field>

      <Field label="封面介绍" hint="写清楚这是什么、给谁测、大概要几分钟">
        <TextArea
          value={meta.intro}
          onChange={(intro) => onChange({ intro })}
          rows={4}
          placeholder="用两三句话介绍这个测试"
        />
      </Field>

      <Field label="开始按钮文字">
        <TextInput
          value={meta.startLabel}
          onChange={(startLabel) => onChange({ startLabel })}
          placeholder="开始答题"
        />
      </Field>

      <div className="grid-2">
        <Field label="主色">
          <ColorInput value={meta.accent} onChange={(accent) => onChange({ accent })} />
        </Field>
        <Field label="背景色" hint="深色背景会自动切成浅色文字">
          <ColorInput value={meta.bg} onChange={(bg) => onChange({ bg })} />
        </Field>
      </div>

      <Field label={`圆角：${meta.radius}px`}>
        <Range value={meta.radius} min={0} max={28} onChange={(radius) => onChange({ radius })} />
      </Field>

      <Field label="页脚小字" hint="留空则不显示，例如写「仅供娱乐」">
        <TextInput
          value={meta.footer}
          onChange={(footer) => onChange({ footer })}
          placeholder="仅作娱乐，不作为心理诊断依据"
        />
      </Field>
    </div>
  );
}
