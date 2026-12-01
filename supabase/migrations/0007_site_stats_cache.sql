-- get_site_stats() counted several large tables on every call. Under the anon
-- role's 3s statement_timeout it was cancelled during Vercel builds (many pages
-- render at once against a cold cache), and the home page was then cached with
-- every counter at 0. Keep the last good result in a one-row table and only
-- recount when it is older than 30 minutes.

create table if not exists public.site_stats_cache (
  id smallint primary key default 1 check (id = 1),
  stats json not null,
  refreshed_at timestamptz not null default now()
);
alter table public.site_stats_cache enable row level security;
revoke all on public.site_stats_cache from anon, authenticated;

create or replace function public.compute_site_stats()
returns json
language sql
stable
security definer
set search_path to 'public'
as $function$
  select json_build_object(
    'learners', (select count(*) from public.profiles),
    'listening_questions', (
      select count(*) from public.questions q
      join public.tests t on t.id = q.test_id
      where t.is_published
        and t.exam_type in ('toeic_full', 'toeic_mini', 'toeic_listening', 'toeic_part')
        and q.part between 1 and 4
    ),
    'grammar_questions', (select count(*) from public.grammar_questions) + (
      select count(*) from public.questions q
      join public.tests t on t.id = q.test_id
      where t.is_published
        and t.exam_type in ('toeic_full', 'toeic_mini', 'toeic_reading', 'toeic_part')
        and q.part in (5, 6)
    ),
    'tests', (select count(*) from public.tests where is_published),
    'words', (select count(distinct coalesce(lemma, lower(word))) from public.vocab_words),
    'grammar_topics', (select count(*) from public.grammar_topics),
    'phrases', (select count(*) from public.phrases),
    'pronunciation_lessons', (select count(*) from public.pronunciation_lessons)
  );
$function$;
revoke execute on function public.compute_site_stats() from public, anon, authenticated;

create or replace function public.get_site_stats()
returns json
language plpgsql
volatile
security definer
set search_path to 'public'
as $function$
declare
  cached public.site_stats_cache%rowtype;
  fresh json;
begin
  select * into cached from public.site_stats_cache where id = 1;
  if found and cached.refreshed_at > now() - interval '30 minutes' then
    return cached.stats;
  end if;
  -- Only one caller recounts; the others keep serving the previous result.
  if found and not pg_try_advisory_xact_lock(hashtext('get_site_stats')) then
    return cached.stats;
  end if;
  fresh := public.compute_site_stats();
  insert into public.site_stats_cache (id, stats, refreshed_at) values (1, fresh, now())
  on conflict (id) do update set stats = excluded.stats, refreshed_at = excluded.refreshed_at;
  return fresh;
end;
$function$;
grant execute on function public.get_site_stats() to anon, authenticated;

insert into public.site_stats_cache (id, stats, refreshed_at)
values (1, public.compute_site_stats(), now())
on conflict (id) do update set stats = excluded.stats, refreshed_at = excluded.refreshed_at;
