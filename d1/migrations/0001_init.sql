-- QEnglishIT on Cloudflare D1 (SQLite).
-- Conventions: ids are UUID text, booleans 0/1, lists and objects JSON text,
-- timestamps ISO-8601 UTC text (2026-12-23T01:02:03.004Z), dates YYYY-MM-DD.
-- Row access rules live in src/lib/db/policy.ts. Keep src/lib/db/schema.ts in step.

-- ===== Accounts =====
CREATE TABLE auth_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,            -- always lower case
  name TEXT,
  email_verified_at TEXT,
  password_hash TEXT,                    -- scrypt$N$r$p$salt$hash; NULL = Google only
  google_sub TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE auth_sessions (
  token_hash TEXT PRIMARY KEY,           -- SHA-256 of the cookie value
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
CREATE INDEX auth_sessions_user_idx ON auth_sessions(user_id);
CREATE INDEX auth_sessions_expiry_idx ON auth_sessions(expires_at);
CREATE TABLE auth_tokens (               -- one-time links sent by email
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('verify','reset')),
  expires_at TEXT NOT NULL
);
CREATE INDEX auth_tokens_user_idx ON auth_tokens(user_id, kind);
CREATE TABLE auth_throttle (             -- fixed-window counters
  key TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  resets_at TEXT NOT NULL
);

CREATE TABLE profiles (
  id TEXT PRIMARY KEY REFERENCES auth_users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  target_score INTEGER DEFAULT 650,
  xp INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_study_date TEXT,
  referral_code TEXT UNIQUE DEFAULT (lower(hex(randomblob(4)))),
  referred_by TEXT REFERENCES profiles(id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX profiles_xp_idx ON profiles(xp DESC);
CREATE TABLE user_roles (
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin','user')),
  PRIMARY KEY (user_id, role)
) WITHOUT ROWID;

-- ===== Content =====
CREATE TABLE content_sources (
  id TEXT PRIMARY KEY, key TEXT NOT NULL UNIQUE, title TEXT NOT NULL, url TEXT,
  license TEXT NOT NULL, attribution TEXT, notes TEXT
);

CREATE TABLE tests (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  collection TEXT NOT NULL DEFAULT 'QEnglishIT 2026',
  description TEXT,
  duration_minutes INTEGER NOT NULL DEFAULT 120,
  total_questions INTEGER NOT NULL DEFAULT 200,
  attempts_count INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  exam_type TEXT NOT NULL DEFAULT 'toeic_full',
  level TEXT,
  difficulty INTEGER CHECK (difficulty BETWEEN 1 AND 5),
  cefr TEXT,
  tags TEXT NOT NULL DEFAULT '[]',
  sections TEXT NOT NULL DEFAULT '[]',
  source_id TEXT REFERENCES content_sources(id),
  sw_revision_id TEXT,                   -- sw_exam_revisions.id (checked by tests_sw_* triggers)
  CHECK (sw_revision_id IS NULL OR exam_type = 'toeic_sw')
);
CREATE INDEX tests_exam_type_idx ON tests(exam_type, difficulty);

CREATE TABLE question_groups (
  id TEXT PRIMARY KEY,
  test_id TEXT REFERENCES tests(id) ON DELETE CASCADE,
  part INTEGER NOT NULL CHECK (part BETWEEN 0 AND 20),
  group_order INTEGER NOT NULL,
  passage TEXT, passage_vi TEXT, transcript TEXT, transcript_vi TEXT,
  image_url TEXT, image_description TEXT, audio_url TEXT,
  section TEXT, instructions TEXT, audio_duration_seconds INTEGER,
  source_id TEXT REFERENCES content_sources(id)
);
CREATE INDEX question_groups_test_idx ON question_groups(test_id, part, group_order);
CREATE INDEX question_groups_part_idx ON question_groups(part, test_id, group_order);

CREATE TABLE questions (
  id TEXT PRIMARY KEY,
  test_id TEXT REFERENCES tests(id) ON DELETE CASCADE,
  group_id TEXT REFERENCES question_groups(id) ON DELETE CASCADE,
  part INTEGER NOT NULL CHECK (part BETWEEN 0 AND 20),
  number INTEGER NOT NULL,
  question_text TEXT,
  options TEXT NOT NULL DEFAULT '[]',
  correct_answer TEXT NOT NULL,
  explanation TEXT, translation TEXT,
  tags TEXT DEFAULT '[]',
  question_type TEXT NOT NULL DEFAULT 'mcq',
  answer_data TEXT,
  difficulty INTEGER CHECK (difficulty BETWEEN 1 AND 5),
  skill_tags TEXT NOT NULL DEFAULT '[]',
  fingerprint TEXT,
  source_id TEXT REFERENCES content_sources(id),
  UNIQUE (test_id, number)
);
CREATE INDEX questions_group_idx ON questions(group_id);
CREATE UNIQUE INDEX questions_fingerprint_uidx ON questions(fingerprint) WHERE fingerprint IS NOT NULL;

CREATE TABLE grammar_topics (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, title_vi TEXT,
  level TEXT NOT NULL DEFAULT '450', category TEXT NOT NULL DEFAULT 'Khác', difficulty TEXT DEFAULT 'Beginner',
  sort_order INTEGER NOT NULL DEFAULT 0, summary TEXT, lecture_md TEXT, examples TEXT DEFAULT '[]', tips_md TEXT,
  is_published INTEGER NOT NULL DEFAULT 1, source_id TEXT REFERENCES content_sources(id)
);
CREATE TABLE grammar_questions (
  id TEXT PRIMARY KEY, topic_id TEXT REFERENCES grammar_topics(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'exercise' CHECK (kind IN ('exercise','quiz')),
  sort_order INTEGER NOT NULL DEFAULT 0, question_text TEXT NOT NULL, options TEXT NOT NULL DEFAULT '[]',
  correct_answer TEXT NOT NULL, explanation TEXT, source_id TEXT REFERENCES content_sources(id)
);
CREATE INDEX grammar_questions_topic_idx ON grammar_questions(topic_id);

CREATE TABLE vocab_collections (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, family TEXT NOT NULL, title TEXT NOT NULL, description TEXT,
  level TEXT, color TEXT, sort_order INTEGER NOT NULL DEFAULT 0, source_id TEXT REFERENCES content_sources(id)
);
CREATE INDEX vocab_collections_family_idx ON vocab_collections(family, sort_order);
CREATE TABLE vocab_words (
  id TEXT PRIMARY KEY,
  word TEXT NOT NULL, ipa TEXT, pos TEXT, meaning_vi TEXT NOT NULL,
  definition_en TEXT, example_en TEXT, example_vi TEXT, cefr TEXT, image_url TEXT,
  lemma TEXT, ipa_us TEXT, ipa_uk TEXT, audio_us_url TEXT, audio_uk_url TEXT,
  syllables TEXT, stress INTEGER, frequency_rank INTEGER,
  word_family TEXT DEFAULT '[]', synonyms TEXT DEFAULT '[]', antonyms TEXT DEFAULT '[]',
  collocations TEXT DEFAULT '[]', examples TEXT DEFAULT '[]', topics TEXT DEFAULT '[]', lists TEXT DEFAULT '[]',
  register TEXT, reviewed INTEGER NOT NULL DEFAULT 0,
  source_id TEXT REFERENCES content_sources(id),
  UNIQUE (word, pos)
);
CREATE INDEX vocab_words_lemma_idx ON vocab_words(lemma);
CREATE TABLE vocab_lessons (
  id TEXT PRIMARY KEY, collection_id TEXT REFERENCES vocab_collections(id) ON DELETE CASCADE,
  slug TEXT NOT NULL, title TEXT NOT NULL, title_vi TEXT, day_number INTEGER, sort_order INTEGER NOT NULL DEFAULT 0,
  source_id TEXT REFERENCES content_sources(id), UNIQUE (collection_id, slug)
);
CREATE TABLE vocab_lesson_words (
  lesson_id TEXT NOT NULL REFERENCES vocab_lessons(id) ON DELETE CASCADE,
  word_id TEXT NOT NULL REFERENCES vocab_words(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (lesson_id, word_id)
) WITHOUT ROWID;
CREATE INDEX vocab_lesson_words_word_idx ON vocab_lesson_words(word_id);

CREATE TABLE reading_passages (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, level TEXT DEFAULT '600', passage_type TEXT,
  paragraphs TEXT NOT NULL DEFAULT '[]', questions TEXT NOT NULL DEFAULT '[]', vocabulary TEXT DEFAULT '[]',
  sort_order INTEGER NOT NULL DEFAULT 0, source_id TEXT REFERENCES content_sources(id)
);
CREATE TABLE listening_lessons (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, kind TEXT NOT NULL DEFAULT 'bilingual', title TEXT NOT NULL,
  level TEXT, topic TEXT, segments TEXT NOT NULL DEFAULT '[]', sort_order INTEGER NOT NULL DEFAULT 0,
  source_id TEXT REFERENCES content_sources(id), audio_url TEXT, audio_duration_seconds INTEGER CHECK (audio_duration_seconds >= 0)
);
CREATE INDEX listening_lessons_kind_idx ON listening_lessons(kind, sort_order);
CREATE TABLE speaking_tasks (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, task_type TEXT NOT NULL, title TEXT NOT NULL, prompt TEXT NOT NULL,
  image_description TEXT, prep_seconds INTEGER DEFAULT 45, response_seconds INTEGER DEFAULT 45,
  sample_answer TEXT, tips_md TEXT, sort_order INTEGER NOT NULL DEFAULT 0, source_id TEXT REFERENCES content_sources(id)
);
CREATE TABLE writing_tasks (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, task_type TEXT NOT NULL, title TEXT NOT NULL, prompt TEXT NOT NULL,
  keywords TEXT, image_description TEXT, time_minutes INTEGER DEFAULT 10,
  sample_answer TEXT, tips_md TEXT, sort_order INTEGER NOT NULL DEFAULT 0, source_id TEXT REFERENCES content_sources(id)
);
CREATE TABLE pronunciation_lessons (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, symbol TEXT NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL,
  description_md TEXT, example_words TEXT NOT NULL DEFAULT '[]', minimal_pairs TEXT NOT NULL DEFAULT '[]',
  practice_sentences TEXT DEFAULT '[]', audio_url TEXT, sort_order INTEGER NOT NULL DEFAULT 0,
  source_id TEXT REFERENCES content_sources(id)
);
CREATE TABLE phrases (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, phrase TEXT NOT NULL, meaning_vi TEXT NOT NULL, definition_en TEXT,
  examples TEXT NOT NULL DEFAULT '[]', level TEXT, topics TEXT DEFAULT '[]', audio_url TEXT,
  source_id TEXT REFERENCES content_sources(id), UNIQUE (kind, phrase)
);
CREATE TABLE irregular_verbs (
  base TEXT PRIMARY KEY, past TEXT NOT NULL, past_participle TEXT NOT NULL, meaning_vi TEXT NOT NULL,
  ipa TEXT, level TEXT, source_id TEXT REFERENCES content_sources(id)
);
CREATE TABLE courses (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, description TEXT, target_score INTEGER,
  cover_url TEXT, sort_order INTEGER NOT NULL DEFAULT 0, source_id TEXT REFERENCES content_sources(id)
);
CREATE TABLE course_lessons (
  id TEXT PRIMARY KEY, course_id TEXT REFERENCES courses(id) ON DELETE CASCADE, slug TEXT NOT NULL, title TEXT NOT NULL,
  lesson_type TEXT NOT NULL DEFAULT 'article', video_url TEXT, content_md TEXT, link_href TEXT,
  duration_minutes INTEGER, sort_order INTEGER NOT NULL DEFAULT 0, source_id TEXT REFERENCES content_sources(id),
  UNIQUE (course_id, slug)
);
CREATE TABLE blog_posts (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, excerpt TEXT, content_md TEXT NOT NULL,
  cover_url TEXT, category TEXT DEFAULT 'Chiến lược', tags TEXT DEFAULT '[]', views INTEGER NOT NULL DEFAULT 0,
  published_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), source_id TEXT REFERENCES content_sources(id)
);
CREATE TABLE documents (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, description TEXT,
  category TEXT NOT NULL DEFAULT 'TOEIC', file_type TEXT DEFAULT 'pdf', file_url TEXT, content_md TEXT,
  downloads INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  source_id TEXT REFERENCES content_sources(id)
);

-- ===== Learner data =====
CREATE TABLE test_attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  test_id TEXT NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('exam','practice')),
  parts TEXT NOT NULL DEFAULT '[1,2,3,4,5,6,7]',
  answers TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','submitted')),
  correct_listening INTEGER DEFAULT 0, correct_reading INTEGER DEFAULT 0,
  score_listening INTEGER, score_reading INTEGER, total_score INTEGER,
  time_spent_seconds INTEGER DEFAULT 0,
  started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  submitted_at TEXT,
  sw_revision_id TEXT
);
CREATE INDEX test_attempts_user_idx ON test_attempts(user_id, test_id);
CREATE INDEX test_attempts_test_idx ON test_attempts(test_id);
CREATE TABLE user_vocab_progress (
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  word_id TEXT NOT NULL REFERENCES vocab_words(id) ON DELETE CASCADE,
  ease REAL NOT NULL DEFAULT 2.5, interval_days INTEGER NOT NULL DEFAULT 0, reps INTEGER NOT NULL DEFAULT 0,
  lapses INTEGER NOT NULL DEFAULT 0, due_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  status TEXT NOT NULL DEFAULT 'learning', updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, word_id)
) WITHOUT ROWID;
CREATE INDEX user_vocab_progress_due_idx ON user_vocab_progress(user_id, due_at);
CREATE TABLE vocabulary_sets (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE, title TEXT NOT NULL,
  description TEXT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX vocabulary_sets_user_idx ON vocabulary_sets(user_id);
CREATE TABLE vocabulary_set_items (
  set_id TEXT NOT NULL REFERENCES vocabulary_sets(id) ON DELETE CASCADE,
  word_id TEXT NOT NULL REFERENCES vocab_words(id) ON DELETE CASCADE,
  added_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (set_id, word_id)
) WITHOUT ROWID;
CREATE TABLE user_vocabulary_cart (
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  word_id TEXT NOT NULL REFERENCES vocab_words(id) ON DELETE CASCADE,
  added_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, word_id)
) WITHOUT ROWID;
CREATE TABLE listening_check_progress (
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  item_key TEXT NOT NULL,                -- "<groupId>:<line>" or "ll:<lessonId>:<line>"
  correct INTEGER NOT NULL DEFAULT 0, attempts INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, item_key)
) WITHOUT ROWID;
CREATE TABLE practice_submissions (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('speaking','writing')), task_id TEXT NOT NULL, content TEXT, audio_path TEXT,
  feedback TEXT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX practice_submissions_user_idx ON practice_submissions(user_id);
CREATE TABLE study_sessions (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE, activity TEXT NOT NULL,
  ref_id TEXT, correct INTEGER DEFAULT 0, total INTEGER DEFAULT 0, xp INTEGER NOT NULL DEFAULT 0,
  duration_seconds INTEGER DEFAULT 0, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX study_sessions_user_idx ON study_sessions(user_id, created_at);
CREATE TABLE user_progress (
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE, item_type TEXT NOT NULL, item_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_progress', score INTEGER,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, item_type, item_id)
) WITHOUT ROWID;

-- ===== Community =====
CREATE TABLE user_feedback (
  id TEXT PRIMARY KEY, user_id TEXT REFERENCES auth_users(id) ON DELETE SET NULL, kind TEXT NOT NULL DEFAULT 'report',
  question_id TEXT, page_url TEXT, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX user_feedback_user_idx ON user_feedback(user_id);
CREATE TABLE feedback_messages (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  feedback_id TEXT REFERENCES user_feedback(id) ON DELETE CASCADE, from_admin INTEGER NOT NULL DEFAULT 0,
  body TEXT NOT NULL, read_at TEXT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX feedback_messages_user_idx ON feedback_messages(user_id);
CREATE INDEX feedback_messages_feedback_idx ON feedback_messages(feedback_id);
CREATE TABLE student_reviews (
  id TEXT PRIMARY KEY, user_id TEXT REFERENCES auth_users(id) ON DELETE SET NULL, display_name TEXT NOT NULL,
  score_before INTEGER, score_after INTEGER, rating INTEGER NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  content TEXT NOT NULL, is_approved INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE referral_events (
  id TEXT PRIMARY KEY, code TEXT NOT NULL, event TEXT NOT NULL DEFAULT 'visit', user_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE site_stats_cache (id INTEGER PRIMARY KEY CHECK (id = 1), stats TEXT NOT NULL, refreshed_at TEXT NOT NULL);

-- ===== Production records =====
CREATE TABLE media_assets (
  id TEXT PRIMARY KEY, bucket TEXT NOT NULL, path TEXT NOT NULL, kind TEXT NOT NULL, owner_table TEXT, owner_id TEXT,
  duration_seconds REAL, bytes INTEGER, voice TEXT, generator TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  source_id TEXT REFERENCES content_sources(id), UNIQUE (bucket, path)
);
CREATE TABLE content_qa (
  id TEXT PRIMARY KEY, item_table TEXT NOT NULL, item_id TEXT NOT NULL, check_name TEXT NOT NULL, status TEXT NOT NULL,
  detail TEXT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- ===== Native TOEIC Speaking & Writing exams =====
CREATE TABLE sw_exam_revisions (
  id TEXT PRIMARY KEY, test_id TEXT NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
  revision TEXT NOT NULL, manifest_sha256 TEXT NOT NULL, task_payload TEXT NOT NULL, manifest_payload TEXT NOT NULL,
  requires_manifest_review INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (test_id, revision, manifest_sha256),
  CHECK (json_extract(manifest_payload, '$.revision') = revision),
  CHECK (json_array_length(task_payload, '$[0]') = 11 AND json_array_length(task_payload, '$[1]') = 8)
);
CREATE TABLE sw_exam_reviews (
  id TEXT PRIMARY KEY REFERENCES sw_exam_revisions(id) ON DELETE CASCADE,
  independent_status TEXT NOT NULL CHECK (independent_status IN ('pending','fail','pass','pass_with_notes')),
  evidence TEXT, admin_status TEXT NOT NULL DEFAULT 'pending' CHECK (admin_status IN ('pending','approved')),
  CHECK (admin_status <> 'approved' OR independent_status IN ('pass','pass_with_notes'))
);

-- The 14 files each revision needs. A file counts once it is registered in
-- media_assets, which the upload scripts do after the object is stored in R2.
CREATE VIEW sw_exam_media_requirements AS
WITH members AS (
  SELECT r.id AS revision_id, r.test_id, r.revision, r.manifest_sha256, json_extract(r.manifest_payload, '$.slug') AS slug,
    s.key AS section, t.key + 1 AS number, json_extract(t.value, '$.slug') AS task_slug, json_extract(t.value, '$.task_type') AS task_type
  FROM sw_exam_revisions r, json_each(r.task_payload) s, json_each(s.value) t
), expected AS (
  SELECT *, CASE WHEN task_type IN ('describe_picture','sentence_picture') THEN 'image' ELSE 'audio' END AS kind
  FROM members WHERE task_type IN ('describe_picture','sentence_picture') OR (section = 0 AND number BETWEEN 5 AND 11)
), files AS (
  SELECT *, 'sw/' || slug || '/' || revision || '/' || manifest_sha256 || '/' || task_slug || CASE kind WHEN 'image' THEN '.webp' ELSE '.mp3' END AS path FROM expected
)
SELECT f.revision_id || '/' || f.task_slug AS id, f.revision_id, f.test_id, f.task_slug, f.kind, f.path,
  coalesce(a.bytes > 0 AND a.kind = f.kind AND (f.kind = 'image' OR a.duration_seconds > 0), 0) AS ready
FROM files f LEFT JOIN media_assets a ON a.bucket = 'media' AND a.path = f.path;
