import {
  checkConfig,
  fail,
  isTestId,
  json,
  MAX_CONFIG_BYTES,
  newTestId,
  readCreatorKey,
  sha256Hex,
  type Env,
} from './_lib';
import { scoreAnswers } from '../../src/engine/score';
import { matchPersonalities } from '../../src/engine/match';

/**
 * 所有接口都在这一个文件里，路由按路径手写分发。
 * 放在 functions/api/[[path]].ts 表示 /api/* 全部走这里。
 */
export const onRequest = async (context: { request: Request; env: Env }): Promise<Response> => {
  const { request, env } = context;
  const url = new URL(request.url);
  const seg = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);

  try {
    // /api/tests
    if (seg[0] === 'tests' && seg.length === 1) {
      if (request.method === 'POST') return saveTest(request, env, null);
      return fail('不支持的请求方式', 405);
    }

    // /api/tests/:id
    if (seg[0] === 'tests' && seg.length === 2) {
      const id = seg[1];
      if (!isTestId(id)) return fail('测试链接格式不对', 400);
      if (request.method === 'GET') return getTest(env, id);
      if (request.method === 'POST' || request.method === 'PUT') return saveTest(request, env, id);
      return fail('不支持的请求方式', 405);
    }

    // /api/tests/:id/submissions
    if (seg[0] === 'tests' && seg.length === 3 && seg[2] === 'submissions') {
      const id = seg[1];
      if (!isTestId(id)) return fail('测试链接格式不对', 400);
      if (request.method === 'POST') return createSubmission(request, env, id);
      return fail('不支持的请求方式', 405);
    }

    // /api/tests/:id/stats
    if (seg[0] === 'tests' && seg.length === 3 && seg[2] === 'stats') {
      const id = seg[1];
      if (!isTestId(id)) return fail('测试链接格式不对', 400);
      if (request.method === 'GET') return getStats(request, env, id);
      return fail('不支持的请求方式', 405);
    }

    // /api/me/tests
    if (seg[0] === 'me' && seg[1] === 'tests' && seg.length === 2) {
      if (request.method === 'GET') return listMyTests(request, env);
      return fail('不支持的请求方式', 405);
    }

    return fail('接口不存在', 404);
  } catch (error) {
    const message = error instanceof Error ? error.message : '服务器出错';
    return fail(message, 500);
  }
};

/** 新建或更新一个测试。有 id 且属于同一把密钥就是更新。 */
async function saveTest(request: Request, env: Env, idFromPath: string | null): Promise<Response> {
  const key = readCreatorKey(request);
  if (!key) return fail('缺少创作者密钥，请先在编辑器里生成', 401);

  const body: any = await request.json().catch(() => null);
  if (!body) return fail('请求内容不是合法 JSON', 400);

  const config = body.config;
  const checked = checkConfig(config);
  if (!checked.ok) return fail(checked.error || '配置不完整', 400);

  const raw = JSON.stringify(config);
  if (raw.length > MAX_CONFIG_BYTES) return fail('配置超过 200KB，删掉一些题目再试', 413);

  const ownerHash = await sha256Hex(key);
  const now = Date.now();
  const targetId: string | null =
    idFromPath || (typeof body.id === 'string' && isTestId(body.id) ? body.id : null);

  if (targetId) {
    const existing: any = await env.DB.prepare('SELECT owner_hash FROM tests WHERE id = ?')
      .bind(targetId)
      .first();
    if (existing) {
      if (existing.owner_hash !== ownerHash) return fail('这个测试不属于当前密钥', 403);
      await env.DB.prepare(
        'UPDATE tests SET title = ?, config = ?, updated_at = ? WHERE id = ?',
      )
        .bind(config.meta?.title ?? '', raw, now, targetId)
        .run();
      return json({ id: targetId, url: `/t/${targetId}`, updatedAt: now, created: false });
    }
  }

  let id = targetId || newTestId();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const clash: any = await env.DB.prepare('SELECT id FROM tests WHERE id = ?').bind(id).first();
    if (!clash) break;
    id = newTestId();
  }

  await env.DB.prepare(
    'INSERT INTO tests (id, owner_hash, title, config, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
  )
    .bind(id, ownerHash, config.meta?.title ?? '', raw, now, now)
    .run();

  return json({ id, url: `/t/${id}`, updatedAt: now, created: true });
}

/** 公开读取一个测试，供答题页使用 */
async function getTest(env: Env, id: string): Promise<Response> {
  const row: any = await env.DB.prepare(
    'SELECT id, title, config, updated_at FROM tests WHERE id = ?',
  )
    .bind(id)
    .first();
  if (!row) return fail('这个测试不存在，或者已经被删除', 404);

  return json({
    id: row.id,
    title: row.title,
    config: JSON.parse(row.config),
    updatedAt: row.updated_at,
  });
}

/** 答题者提交答案：服务端按配置重新算分，不信任前端传的结果 */
async function createSubmission(request: Request, env: Env, id: string): Promise<Response> {
  const row: any = await env.DB.prepare('SELECT config FROM tests WHERE id = ?').bind(id).first();
  if (!row) return fail('这个测试不存在', 404);

  const body: any = await request.json().catch(() => null);
  const answers = body?.answers;
  if (!answers || typeof answers !== 'object') return fail('缺少答案', 400);

  const config = JSON.parse(row.config);
  const clean: Record<string, string> = {};
  for (const question of config.questions) {
    const value = answers[question.id];
    if (typeof value === 'string' && question.options.some((o: any) => o.id === value)) {
      clean[question.id] = value;
    }
  }
  if (Object.keys(clean).length === 0) return fail('答案里没有有效选项', 400);

  const score = scoreAnswers(config, clean);
  const matches = matchPersonalities(config, score.positions);
  const top = matches[0];

  const nickname =
    typeof body?.nickname === 'string' ? body.nickname.trim().slice(0, 24) : '';

  await env.DB.prepare(
    'INSERT INTO submissions (id, test_id, answers, result_code, result_name, similarity, positions, nickname, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(
      crypto.randomUUID(),
      id,
      JSON.stringify(clean),
      top?.personality.code ?? '',
      top?.personality.name ?? '',
      top?.similarity ?? 0,
      JSON.stringify(score.positions),
      nickname,
      Date.now(),
    )
    .run();

  return json({
    ok: true,
    code: top?.personality.code ?? '',
    name: top?.personality.name ?? '',
    similarity: top?.similarity ?? 0,
  });
}

/**
 * 统计：只有拿着创作者密钥的人能看。
 * 逐题分布和每日趋势都在服务端算，前端只负责画。
 */
async function getStats(request: Request, env: Env, id: string): Promise<Response> {
  const key = readCreatorKey(request);
  if (!key) return fail('缺少创作者密钥，无法查看统计', 401);

  const ownerHash = await sha256Hex(key);
  const test: any = await env.DB.prepare(
    'SELECT id, title, owner_hash, config, updated_at FROM tests WHERE id = ?',
  )
    .bind(id)
    .first();
  if (!test) return fail('测试不存在', 404);
  if (test.owner_hash !== ownerHash) return fail('这个测试不属于当前密钥', 403);

  const config = JSON.parse(test.config);

  const totalRow: any = await env.DB.prepare(
    'SELECT COUNT(*) AS c FROM submissions WHERE test_id = ?',
  )
    .bind(id)
    .first();
  const total = totalRow?.c ?? 0;

  const codeRows: any = await env.DB.prepare(
    `SELECT result_code AS code, result_name AS name, COUNT(*) AS c
     FROM submissions WHERE test_id = ?
     GROUP BY result_code, result_name
     ORDER BY c DESC`,
  )
    .bind(id)
    .all();

  // 逐题分布需要答案明细，最多取 5000 条，超出时告诉前端是不完整的
  const sampleRows: any = await env.DB.prepare(
    `SELECT answers, result_code, result_name, similarity, created_at
     FROM submissions WHERE test_id = ?
     ORDER BY created_at DESC LIMIT 5000`,
  )
    .bind(id)
    .all();
  const records: any[] = sampleRows?.results ?? [];

  const questions = config.questions.map((question: any) => {
    const counts: Record<string, number> = {};
    for (const record of records) {
      let parsed: any = {};
      try {
        parsed = JSON.parse(record.answers);
      } catch {
        parsed = {};
      }
      const value = parsed[question.id];
      if (typeof value === 'string') counts[value] = (counts[value] ?? 0) + 1;
    }
    let answered = 0;
    for (const value of Object.values(counts)) answered += value;
    return {
      id: question.id,
      text: question.text,
      answered,
      options: question.options.map((option: any) => ({
        id: option.id,
        text: option.text,
        count: counts[option.id] ?? 0,
        percent: answered > 0 ? (counts[option.id] ?? 0) / answered : 0,
      })),
    };
  });

  // 按北京时间的自然日归组，避免 UTC 跨天
  const dayKey = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const dayCounts: Record<string, number> = {};
  for (const record of records) {
    const day = dayKey.format(new Date(record.created_at));
    dayCounts[day] = (dayCounts[day] ?? 0) + 1;
  }
  const daily = Object.keys(dayCounts)
    .sort()
    .slice(-14)
    .map((day) => ({ date: day, count: dayCounts[day] }));

  return json({
    test: {
      id: test.id,
      title: test.title,
      updatedAt: test.updated_at,
      questionCount: config.questions.length,
      personalityCount: config.personalities.length,
    },
    total,
    truncated: total > records.length,
    codes: (codeRows?.results ?? []).map((row: any) => ({
      code: row.code,
      name: row.name,
      count: row.c,
      percent: total > 0 ? row.c / total : 0,
    })),
    daily,
    questions,
    recent: records.slice(0, 20).map((record: any) => ({
      createdAt: record.created_at,
      code: record.result_code,
      name: record.result_name,
      similarity: record.similarity,
    })),
  });
}

/** 列出这把密钥发布过的测试，带答题数 */
async function listMyTests(request: Request, env: Env): Promise<Response> {
  const key = readCreatorKey(request);
  if (!key) return fail('缺少创作者密钥', 401);

  const ownerHash = await sha256Hex(key);
  const rows: any = await env.DB.prepare(
    `SELECT t.id, t.title, t.updated_at,
            (SELECT COUNT(*) FROM submissions s WHERE s.test_id = t.id) AS submissions
     FROM tests t
     WHERE t.owner_hash = ?
     ORDER BY t.updated_at DESC
     LIMIT 50`,
  )
    .bind(ownerHash)
    .all();

  return json({ tests: rows?.results ?? [] });
}
