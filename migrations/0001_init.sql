-- 测试配置：一份配置就是一个测试
CREATE TABLE IF NOT EXISTS tests (
  id TEXT PRIMARY KEY,
  owner_hash TEXT NOT NULL,
  title TEXT NOT NULL,
  config TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tests_owner ON tests (owner_hash, updated_at);

-- 答题记录：不需要登录，匿名提交
CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  test_id TEXT NOT NULL,
  answers TEXT NOT NULL,
  result_code TEXT NOT NULL DEFAULT '',
  result_name TEXT NOT NULL DEFAULT '',
  similarity REAL NOT NULL DEFAULT 0,
  positions TEXT NOT NULL DEFAULT '{}',
  nickname TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_submissions_test ON submissions (test_id, created_at);
