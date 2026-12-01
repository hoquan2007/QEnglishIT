// Disposable in-memory PostgreSQL integration. Pass an extracted PGlite
// 0.6.0 package's dist directory. No network, credentials or live DB needed.
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

if (!process.argv[2]) throw new Error('Usage: node scripts/qa/sw-native.pglite.mjs <pglite-dist> [offline-seed.sql]');
const dist = resolve(process.argv[2]);
const { PGlite } = await import(pathToFileURL(join(dist,'index.js')));
const { pgcrypto } = await import(pathToFileURL(join(dist,'contrib','pgcrypto.js')));
const db = await PGlite.create({ extensions:{pgcrypto} });
const seed = process.argv[3] ?? 'content/_reports/sw-native-draft-seed-20261125-0307.sql';
const execFile = file => db.exec(readFileSync(file,'utf8'));
let stage = 'bootstrap';
try {
  // Supabase-compatible auth and storage metadata fixtures, not a storage server.
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    create schema auth;
    create schema storage;
    create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create table storage.buckets(id text primary key,name text,public boolean);
    create table storage.objects(id uuid default gen_random_uuid() primary key,bucket_id text,name text,metadata jsonb,unique(bucket_id,name));
    alter table storage.objects enable row level security;
    create function storage.foldername(text) returns text[] language sql immutable as $$select string_to_array($1,'/')$$;
    grant usage on schema public,auth,storage to anon,authenticated,service_role;
    alter default privileges in schema public grant all on tables to anon,authenticated,service_role;
    alter default privileges in schema public grant execute on functions to anon,authenticated,service_role;
  `);
  for (const file of readdirSync('supabase/migrations').filter(f=>/^000[1-6]_/.test(f)).sort()) {
    if (file.startsWith('0006_')) {
      stage = 'legacy fixtures';
      await db.exec(`
        insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-4000-8000-000000000604','legacy@example.invalid','{}');
        insert into public.tests(id,slug,title,exam_type,total_questions,duration_minutes) values
          ('00000000-0000-4000-8000-000000000611','legacy-sw','Legacy SW','toeic_sw',19,80),
          ('00000000-0000-4000-8000-000000000612','legacy-lr','Legacy LR','toeic_full',200,120);
        insert into public.test_attempts(id,user_id,test_id,mode,answers) values
          ('00000000-0000-4000-8000-000000000621','00000000-0000-4000-8000-000000000604','00000000-0000-4000-8000-000000000611','exam','{"legacy":"answer"}');
      `);
    }
    stage = file;
    await execFile(join('supabase/migrations',file));
    console.log('PASS',stage);
  }
  stage = 'legacy and objective attempts';
  await db.exec(`
    begin;
    set local role authenticated;
    select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000604',true);
    do $$
    declare aid uuid; rid uuid;
    begin
      if not exists(select 1 from public.test_attempts where id='00000000-0000-4000-8000-000000000621' and sw_revision_id is null and answers='{"legacy":"answer"}') then
        raise exception 'Legacy attempt lost or incorrectly pinned';
      end if;
      update public.test_attempts set time_spent_seconds=10 where id='00000000-0000-4000-8000-000000000621';
      if not found then raise exception 'Legacy attempt update blocked'; end if;
      insert into public.test_attempts(user_id,test_id,mode) values(auth.uid(),'00000000-0000-4000-8000-000000000612','exam') returning id,sw_revision_id into aid,rid;
      if rid is not null then raise exception 'Objective attempt incorrectly pinned'; end if;
      begin
        update public.test_attempts set test_id='00000000-0000-4000-8000-000000000611' where id=aid;
        raise exception 'TEST FAILURE: objective attempt converted to SW';
      exception when raise_exception then
        if sqlerrm not like 'SW attempt identity%' then raise; end if;
      end;
    end $$;
    rollback;
  `);
  console.log('PASS',stage);
  stage = 'draft seed';
  await db.exec("insert into public.content_sources(key,title,license) values('original','Original','original')");
  await execFile(seed);
  const inventory = await db.query('select count(distinct revision_id)::int as sets,count(*)::int as tasks from public.sw_exam_members');
  console.log('PASS',stage,inventory.rows[0]);
  stage = 'adversarial integration';
  await execFile('scripts/qa/sw-native.integration.sql');
  console.log('PASS',stage);
} catch (error) {
  console.error(stage,error.code,error.message,error.detail,error.where);
  process.exitCode = 1;
} finally {
  await db.close();
}
