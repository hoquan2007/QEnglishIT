// The data layer that replaced Postgres: query translation, access rules, triggers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { memoryDatabase } from '../d1-local.mjs';
import { serviceClient } from '../db.mjs';
import { loadSwDrafts, seedSwDraft } from '../seed-sw.mjs';
import { QueryBuilder } from '../../src/lib/db/query.ts';
import { rpc, run } from '../../src/lib/db/engine.ts';
import { TABLES } from '../../src/lib/db/schema.ts';

const ok = async query => { const r = await query; assert.equal(r.error, null, r.error?.message); return r.data; };
const refused = async query => assert.equal((await query).error?.code, '42501');
const as = (db, uid, admin = false) => ({
  from: table => new QueryBuilder(table, q => run(db, JSON.parse(JSON.stringify(q)), { uid, admin })),
  rpc: (name, args = {}) => rpc(db, name, args, { uid, admin }),
});

async function setup() {
  const db = memoryDatabase(), service = serviceClient(db);
  for (const id of ['ann', 'bob', 'root']) {
    db.sqlite.prepare('INSERT INTO auth_users (id, email) VALUES (?, ?)').run(id, `${id}@example.test`);
    db.sqlite.prepare('INSERT INTO profiles (id, display_name) VALUES (?, ?)').run(id, id);
  }
  await ok(service.from('tests').insert([
    { id: 't1', slug: 'live', title: 'Live', is_published: true, tags: ['a', 'b'] },
    { id: 't2', slug: 'draft', title: 'Draft', is_published: false, tags: [] },
  ]));
  await ok(service.from('question_groups').insert([
    { id: 'g1', test_id: 't1', part: 1, group_order: 1, transcript: 'Hello "you"' },
    { id: 'g2', test_id: 't2', part: 1, group_order: 1, transcript: 'secret' },
  ]));
  const question = { part: 1, question_text: 'Q?', options: [{ key: 'A', text: 'Yes, "ok"' }], correct_answer: 'A' };
  await ok(service.from('questions').insert([{ id: 'q1', test_id: 't1', group_id: 'g1', number: 1, ...question }, { id: 'q2', test_id: 't2', group_id: 'g2', number: 1, ...question }]));
  await ok(service.from('vocab_words').insert([
    { id: 'w1', word: 'Apple', pos: 'n', meaning_vi: 'quả táo', topics: ['food'] },
    { id: 'w2', word: 'apply', pos: 'v', meaning_vi: 'ứng tuyển vào một vị trí công việc nào đó', topics: null },
  ]));
  return { db, service, anon: as(db, null), ann: as(db, 'ann'), bob: as(db, 'bob'), root: as(db, 'root', true) };
}

test('schema.ts matches the migrated tables', () => {
  const { sqlite } = memoryDatabase();
  for (const [name, def] of Object.entries(TABLES)) {
    const actual = sqlite.prepare(`PRAGMA table_info(${name})`).all().map(c => c.name).sort();
    assert.deepEqual(Object.keys(def.columns).sort(), actual, name);
  }
});

test('nested selects, counts, filters, ordering and decoding', async () => {
  const { anon, service } = await setup();
  const [group] = await ok(anon.from('question_groups').select('*, questions(*)').eq('test_id', 't1').in('part', [1, 2]).order('part'));
  assert.equal(group.transcript, 'Hello "you"');
  assert.deepEqual(group.questions[0].options, [{ key: 'A', text: 'Yes, "ok"' }]);
  assert.equal(group.questions[0].answer_data, null);
  assert.equal((await ok(anon.from('question_groups').select('id, tests(title, tags)').eq('id', 'g1').maybeSingle())).tests.title, 'Live');
  assert.deepEqual((await ok(anon.from('question_groups').select('id, tests(title, tags)').eq('id', 'g1').single())).tests.tags, ['a', 'b']);

  await ok(service.from('vocab_collections').insert({ id: 'c', slug: 'c', family: 'toeic', title: 'C' }));
  await ok(service.from('vocab_lessons').insert({ id: 'l', collection_id: 'c', slug: 'l', title: 'L' }));
  await ok(service.from('vocab_lesson_words').insert([{ lesson_id: 'l', word_id: 'w1' }, { lesson_id: 'l', word_id: 'w2' }]));
  const [c] = await ok(anon.from('vocab_collections').select('id, vocab_lessons(id, vocab_lesson_words(count))').eq('family', 'toeic'));
  assert.deepEqual(c.vocab_lessons, [{ id: 'l', vocab_lesson_words: [{ count: 2 }] }]);
  const lesson = await ok(anon.from('vocab_lessons').select('id, vocab_lesson_words(sort_order, vocab_words(*))').eq('slug', 'l').maybeSingle());
  assert.deepEqual(lesson.vocab_lesson_words.map(x => x.vocab_words.word).sort(), ['Apple', 'apply']);
  assert.equal(lesson.vocab_lesson_words.find(x => x.vocab_words.id === 'w1').vocab_words.reviewed, false);

  assert.equal((await ok(anon.from('vocab_words').select('*').or('word.ilike.APP%,meaning_vi.ilike.%zzz%').limit(12))).length, 2);
  assert.equal((await ok(anon.from('vocab_words').select('*').or('word.ilike.một vị trí công việc nào%,meaning_vi.ilike.%một vị trí công việc nào%'))).length, 1);
  const counted = await anon.from('vocab_words').select('id', { count: 'exact', head: true });
  assert.deepEqual([counted.count, counted.data], [2, null]);
  assert.equal(await ok(anon.from('tests').select('*').eq('slug', 'none').maybeSingle()), null);
  assert.equal((await anon.from('tests').select('*').eq('slug', 'none').single()).error.code, 'PGRST116');
});

test('drafts stay hidden from every path', async () => {
  const { anon, ann, root } = await setup();
  assert.deepEqual((await ok(anon.from('tests').select('slug'))).map(t => t.slug), ['live']);
  assert.equal((await ok(ann.from('question_groups').select('*, questions(*)').eq('test_id', 't2'))).length, 0);
  assert.equal((await ok(ann.from('questions').select('id').in('id', ['q1', 'q2']))).length, 1);
  assert.equal((await ok(root.from('tests').select('slug'))).length, 2);
});

test('learner rows belong to their owner', async () => {
  const { anon, ann, bob, root } = await setup();
  const { id } = await ok(ann.from('test_attempts').insert({ user_id: 'ann', test_id: 't1', mode: 'exam', parts: [1] }).select('id').single());
  await refused(bob.from('test_attempts').insert({ user_id: 'ann', test_id: 't1', mode: 'exam' }));
  await refused(anon.from('test_attempts').insert({ user_id: 'ann', test_id: 't1', mode: 'exam' }));
  assert.equal((await bob.from('test_attempts').update({ status: 'submitted' }).eq('id', id).select('id').single()).error.code, 'PGRST116');
  await refused(ann.from('test_attempts').update({ user_id: 'bob' }).eq('id', id));
  assert.equal((await ok(bob.from('test_attempts').select('*'))).length, 0);
  assert.equal((await ok(anon.from('test_attempts').select('*'))).length, 0);
  assert.equal((await ok(root.from('test_attempts').select('*'))).length, 1);
  await ok(bob.from('test_attempts').delete().eq('id', id));
  assert.equal((await ok(ann.from('test_attempts').select('*'))).length, 1);

  // compare-and-swap on the stored answers
  await ok(ann.from('test_attempts').update({ answers: { __v: '1' } }).eq('id', id));
  assert.ok((await ann.from('test_attempts').update({ answers: { __v: '3' } }).eq('id', id).contains('answers', { __v: '2' }).select('id').single()).error);
  await ok(ann.from('test_attempts').update({ answers: { __v: '2' } }).eq('id', id).contains('answers', { __v: '1' }).select('id').single());
});

test('sets, carts, progress and profile rules', async () => {
  const { ann, bob, anon } = await setup();
  const set = await ok(ann.from('vocabulary_sets').insert({ user_id: 'ann', title: 'Mine' }).select('id, title').single());
  await ok(ann.from('vocabulary_set_items').upsert({ set_id: set.id, word_id: 'w1' }));
  await ok(ann.from('vocabulary_set_items').upsert({ set_id: set.id, word_id: 'w1' }));
  await bob.from('vocabulary_set_items').upsert({ set_id: set.id, word_id: 'w2' });
  assert.equal((await ok(ann.from('vocabulary_set_items').select('vocab_words(*)').eq('set_id', set.id))).length, 1);
  assert.equal((await ok(bob.from('vocabulary_set_items').select('*'))).length, 0);
  assert.deepEqual((await ok(ann.from('vocabulary_sets').select('id, vocabulary_set_items(count)')))[0].vocabulary_set_items, [{ count: 1 }]);
  await refused(ann.from('vocabulary_sets').upsert({ id: set.id, user_id: 'ann', title: 'x' }));

  const progress = score => ({ user_id: 'ann', item_type: 'x', item_id: '1', status: 'completed', score });
  await ok(ann.from('user_progress').upsert(progress(50)));
  await ok(ann.from('user_progress').upsert(progress(80)));
  assert.deepEqual(await ok(ann.from('user_progress').select('score')), [{ score: 80 }]);
  await refused(bob.from('user_progress').upsert(progress(1)));

  await refused(ann.from('profiles').update({ xp: 999999 }).eq('id', 'ann'));
  await refused(ann.from('user_roles').insert({ user_id: 'ann', role: 'admin' }));
  await ok(bob.from('profiles').update({ display_name: 'hacked' }).eq('id', 'ann'));
  assert.equal((await ok(ann.from('profiles').select('*').eq('id', 'ann').single())).display_name, 'ann');
  assert.equal((await ok(anon.from('profiles').select('*'))).length, 0);
});

test('feedback, reviews and admin moderation', async () => {
  const { anon, ann, bob, root } = await setup();
  await ok(anon.from('user_feedback').insert({ user_id: null, kind: 'report', message: 'hi' }));
  await refused(anon.from('user_feedback').insert({ user_id: 'ann', kind: 'report', message: 'hi' }));
  await ok(ann.from('user_feedback').insert({ user_id: 'ann', message: 'help' }));
  const [f] = await ok(ann.from('user_feedback').select('id'));
  await refused(ann.from('feedback_messages').insert({ user_id: 'ann', feedback_id: f.id, from_admin: true, body: 'x' }));
  await ok(root.from('feedback_messages').insert({ user_id: 'ann', feedback_id: f.id, from_admin: true, body: 'reply' }));
  await ok(ann.from('feedback_messages').update({ read_at: new Date().toISOString() }).eq('from_admin', true));
  assert.equal((await ok(ann.from('user_feedback').select('id, feedback_messages(body, read_at)')))[0].feedback_messages.length, 1);
  await refused(ann.from('user_feedback').update({ status: 'resolved' }).eq('id', f.id));
  await ok(root.from('user_feedback').update({ status: 'resolved' }).eq('id', f.id));

  await refused(ann.from('student_reviews').insert({ user_id: 'ann', display_name: 'A', content: 'c', is_approved: true }));
  await ok(ann.from('student_reviews').insert({ user_id: 'ann', display_name: 'A', content: 'c' }));
  assert.equal((await ok(bob.from('student_reviews').select('*'))).length, 0);
  await ok(root.from('student_reviews').update({ is_approved: true }).eq('display_name', 'A'));
  assert.equal((await ok(anon.from('student_reviews').select('*').eq('is_approved', true))).length, 1);
});

test('hostile queries are refused', async () => {
  const { db, ann, root } = await setup();
  for (const table of ['auth_users', 'auth_sessions', 'site_stats_cache', 'sqlite_master', 'tests; DROP TABLE tests', '__proto__', 'constructor']) {
    assert.ok((await ann.from(table).select('*')).error, table);
    assert.ok((await root.from(table).select('*')).error, table);
  }
  assert.ok((await ann.from('tests').select('id, (SELECT 1)')).error);
  assert.ok((await ann.from('tests').select('id').eq('id = id OR 1', '1')).error);
  assert.ok((await ann.from('tests').select('id').order('id; --')).error);
  assert.ok((await ann.from('test_attempts').select('id').contains('answers', { "a') OR 1=1 --": 'x' })).error);
  await refused(ann.from('tests').update({ title: 'x' }).eq('id', 't1'));
  await refused(ann.from('questions').delete().eq('id', 'q1'));
  await refused(ann.from('tests').insert({ slug: 'x', title: 'x' }));
  // forged description of a query, as a browser could post it
  const forged = extra => run(db, { table: 'tests', op: 'select', columns: 'id', filters: [], order: [], ...extra }, { uid: 'ann', admin: false });
  assert.ok((await forged({ order: [{ column: 'id', asc: true }], limit: '1; DROP TABLE tests' })).data !== undefined);
  assert.ok((await forged({ filters: [{ op: 'raw', column: 'id', value: '1' }] })).error);
  assert.ok((await forged({ op: 'delete', filters: [] })).error);
  assert.equal(db.sqlite.prepare('SELECT count(*) AS n FROM tests').get().n, 2);
});

test('study streaks, counters, stats and leaderboard', async () => {
  const { db, anon, ann } = await setup();
  const study = xp => ok(ann.rpc('record_study', { _activity: 'x', _ref: null, _correct: 1, _total: 1, _xp: xp, _seconds: 1 }));
  assert.ok((await anon.rpc('record_study', { _activity: 'x', _xp: 1 })).error);
  await study(10); await study(9999); await study(-5);
  const me = () => ok(ann.from('profiles').select('xp, streak, longest_streak').eq('id', 'ann').single());
  assert.deepEqual(await me(), { xp: 510, streak: 1, longest_streak: 1 });
  const day = n => new Date(Date.now() + 7 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
  db.sqlite.prepare("UPDATE profiles SET last_study_date = ?, streak = 4, longest_streak = 4 WHERE id = 'ann'").run(day(-1));
  await study(1);
  assert.equal((await me()).streak, 5);
  db.sqlite.prepare("UPDATE profiles SET last_study_date = ? WHERE id = 'ann'").run(day(-3));
  await study(1);
  assert.deepEqual([(await me()).streak, (await me()).longest_streak], [1, 5]);
  await ok(anon.rpc('increment_test_attempts', { _test: 't1' }));
  assert.equal((await ok(anon.from('tests').select('attempts_count').eq('id', 't1').single())).attempts_count, 1);
  const stats = await ok(anon.rpc('get_site_stats'));
  assert.deepEqual([stats.learners, stats.tests, stats.listening_questions, stats.words], [3, 1, 1, 2]);
  assert.equal((await ok(anon.rpc('get_leaderboard')))[0].id, 'ann');
  assert.ok((await anon.rpc('sw_media_ready', { p_revision_id: 'x' })).error);
});

test('SW drafts: import, publication gate, pinned attempts', async () => {
  const { db, service, ann, bob, anon, root } = await setup();
  await ok(service.from('content_sources').insert({ key: 'original', title: 'Original', license: 'original' }));
  const draft = loadSwDrafts(undefined, 'qe-sw-001')[0];
  const { testId, revisionId } = await seedSwDraft(service, draft);
  assert.deepEqual((await seedSwDraft(service, draft)).revisionId, revisionId);
  const parent = () => service.from('tests').select('*').eq('id', testId).single();
  const publish = () => service.from('tests').update({ is_published: true }).eq('id', testId);
  assert.equal((await ok(parent())).is_published, false);
  assert.match((await publish()).error.message, /approved independent review/);
  await ok(root.from('sw_exam_reviews').update({ admin_status: 'approved' }).eq('id', revisionId));
  assert.match((await publish()).error.message, /14 media/);
  const files = await ok(service.from('sw_exam_media_requirements').select('*').eq('revision_id', revisionId));
  assert.equal(files.length, 14);
  await ok(service.from('media_assets').upsert(files.map(f => ({ bucket: 'media', path: f.path, kind: f.kind, bytes: 10, duration_seconds: f.kind === 'audio' ? 2.5 : null })), { onConflict: 'bucket,path' }));
  assert.equal(await ok(service.rpc('sw_media_ready', { p_revision_id: revisionId })), true);
  assert.equal((await ok(anon.from('sw_exam_revisions').select('id'))).length, 0);
  await ok(publish());
  assert.equal((await ok(anon.from('sw_exam_revisions').select('id'))).length, 1);

  const attempt = { user_id: 'ann', test_id: testId, mode: 'exam', parts: [] };
  assert.match((await ann.from('test_attempts').insert(attempt)).error.message, /published revision/);
  await ok(ann.from('test_attempts').insert({ ...attempt, sw_revision_id: revisionId }));
  assert.match((await service.from('test_attempts').insert({ ...attempt, test_id: 't1', sw_revision_id: revisionId })).error.message, /published revision/);
  assert.match((await service.from('question_groups').insert({ test_id: testId, part: 1, group_order: 1 })).error.message, /native revision/);
  assert.match((await service.from('sw_exam_revisions').update({ requires_manifest_review: true }).eq('id', revisionId)).error.message, /immutable/);
  assert.match((await service.from('sw_exam_reviews').update({ admin_status: 'pending' }).eq('id', revisionId)).error.message, /Unpublish/);

  // after unpublishing, only the learner who started it still reads the exam
  await ok(service.from('tests').update({ is_published: false }).eq('id', testId));
  assert.equal((await ok(ann.from('sw_exam_revisions').select('id'))).length, 1);
  assert.equal((await ok(ann.from('tests').select('id').eq('id', testId))).length, 1);
  assert.equal((await ok(bob.from('sw_exam_revisions').select('id'))).length, 0);
  assert.equal(db.sqlite.prepare('PRAGMA foreign_key_check').all().length, 0);
});
