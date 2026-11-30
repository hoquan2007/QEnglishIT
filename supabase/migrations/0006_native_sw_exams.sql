-- Native productive exams. Existing objective questions and standalone practice remain separate.
begin;

create table public.sw_exam_revisions (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.tests(id) on delete cascade,
  revision text not null,
  manifest_sha256 text not null,
  task_payload text not null,
  manifest_payload text not null,
  requires_manifest_review boolean not null default false,
  created_at timestamptz not null default now(),
  unique (test_id, id),
  unique (test_id, revision, manifest_sha256),
  check (revision = encode(sha256(convert_to(task_payload,'UTF8')),'hex')),
  check (manifest_sha256 = encode(sha256(convert_to(manifest_payload,'UTF8')),'hex')),
  check ((manifest_payload::jsonb->>'revision' = revision) is true),
  check (jsonb_array_length(task_payload::jsonb) = 2
    and jsonb_array_length(task_payload::jsonb->0) = 11
    and jsonb_array_length(task_payload::jsonb->1) = 8)
);

alter table public.tests add column sw_revision_id uuid;
alter table public.tests add constraint tests_sw_revision_fk
  foreign key (id, sw_revision_id) references public.sw_exam_revisions(test_id,id);
alter table public.tests add constraint tests_sw_revision_type
  check (sw_revision_id is null or exam_type = 'toeic_sw');
update public.tests set is_published=false where exam_type='toeic_sw';

-- Pin every new native attempt to the exact task + manifest snapshot. Legacy
-- attempts predate these snapshots and keep their original data and null pin.
alter table public.test_attempts add column sw_revision_id uuid;
alter table public.test_attempts add constraint test_attempts_sw_revision_fk
  foreign key (test_id, sw_revision_id) references public.sw_exam_revisions(test_id,id);
create index test_attempts_sw_revision_owner_idx on public.test_attempts(user_id,sw_revision_id)
  where sw_revision_id is not null;

-- Ordered membership is derived from immutable snapshots, avoiding drift between
-- the fingerprinted payload and a second mutable copy of the tasks.
create view public.sw_exam_members with (security_invoker = true) as
select r.id as revision_id, r.test_id, s.section, t.ordinality::int as number,
  t.task->>'slug' as task_slug, t.task->>'task_type' as task_type,
  t.task as task_payload,
  (r.manifest_payload::jsonb->s.section->'tasks'->(t.ordinality::int-1))->'rubric' as rubric
from public.sw_exam_revisions r
cross join (values ('speaking',0),('writing',1)) s(section,idx)
cross join lateral jsonb_array_elements(r.task_payload::jsonb->s.idx)
  with ordinality t(task,ordinality);

-- Media paths include BOTH fingerprints. A registry row alone is insufficient:
-- require a matching Storage object, nonempty size, MIME and audio duration.
-- The service-role-only view is also the source of truth for QA accounting.
create view public.sw_exam_media_requirements as
with expected as (
  select r.id as revision_id, r.test_id, m.task_slug,
    case when m.task_type in ('describe_picture','sentence_picture') then 'image' else 'audio' end as kind,
    'sw/' || (r.manifest_payload::jsonb->>'slug') || '/' || r.revision || '/' || r.manifest_sha256 || '/' || m.task_slug ||
      case when m.task_type in ('describe_picture','sentence_picture') then '.webp' else '.mp3' end as path
  from public.sw_exam_revisions r join public.sw_exam_members m on m.revision_id=r.id
  where m.task_type in ('describe_picture','sentence_picture') or (m.section='speaking' and m.number between 5 and 11)
)
select e.revision_id::text || '/' || e.task_slug as id, e.*, coalesce(a.bytes > 0 and o.id is not null and b.public
  and a.kind=e.kind and o.metadata->>'size'=a.bytes::text
  and case when e.kind='image' then o.metadata->>'mimetype'='image/webp'
    else o.metadata->>'mimetype'='audio/mpeg' and a.duration_seconds > 0
      and a.duration_seconds < 'Infinity'::real end, false) as ready
from expected e
left join public.media_assets a on a.bucket='media' and a.path=e.path
left join storage.objects o on o.bucket_id='media' and o.name=e.path
left join storage.buckets b on b.id='media';
revoke all on public.sw_exam_media_requirements from public,anon,authenticated;
grant select on public.sw_exam_media_requirements to service_role;

create function public.sw_media_ready(p_revision_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*)=14 and count(*) filter (where kind='image' and ready)=7
    and count(*) filter (where kind='audio' and ready)=7
  from public.sw_exam_media_requirements where revision_id=p_revision_id;
$$;
revoke execute on function public.sw_media_ready(uuid) from public;
grant execute on function public.sw_media_ready(uuid) to anon,authenticated,service_role;

-- Check exact review identity, complete unique task membership, and verdicts.
-- Missing or stale reviews remain pending. Notes are retained for admin review.
create function public.sw_review_status(p_slug text, p_revision text, p_tasks jsonb, p_review jsonb,
  p_manifest_sha256 text, p_requires_manifest_review boolean)
returns text language plpgsql immutable set search_path = '' as $$
declare
  task jsonb;
  reviewed jsonb;
  noted boolean := false;
begin
  if p_review is null or p_review->>'slug' is distinct from p_slug
    or p_review->>'revision' is distinct from p_revision then return 'pending'; end if;
  if (p_requires_manifest_review or p_review ? 'manifest_sha256')
    and p_review->>'manifest_sha256' is distinct from p_manifest_sha256 then return 'pending'; end if;
  if coalesce(p_review->>'review_type','') not in ('independent_productive_blind_review','independent_productive_review')
    or jsonb_typeof(p_review->'tasks') is distinct from 'array' then return 'fail'; end if;
  if jsonb_array_length(p_review->'tasks') <> 19 then return 'fail'; end if;
  if coalesce(p_review->>'verdict','pass') not in ('pass','pass_with_note','pass_with_notes') then return 'fail'; end if;
  noted := coalesce(p_review->>'verdict','pass') <> 'pass';
  for task in select value from jsonb_array_elements((p_tasks->0)||(p_tasks->1)) loop
    if (select count(*) from jsonb_array_elements(p_review->'tasks') x
        where x->>'slug' = task->>'slug') <> 1 then return 'fail'; end if;
    select x into reviewed from jsonb_array_elements(p_review->'tasks') x where x->>'slug' = task->>'slug';
    if coalesce(reviewed->>'verdict','') not in ('pass','pass_with_note','pass_with_notes')
      or jsonb_typeof(reviewed->'independent_response_or_check') is distinct from 'string'
      or jsonb_typeof(reviewed->'prompt_and_stimulus') is distinct from 'string'
      or jsonb_typeof(reviewed->'timing_check') is distinct from 'string'
      or coalesce(btrim(reviewed->>'independent_response_or_check'),'') = ''
      or coalesce(btrim(reviewed->>'prompt_and_stimulus'),'') = ''
      or coalesce(btrim(reviewed->>'timing_check'),'') = '' then return 'fail'; end if;
    if reviewed->>'task_type' is not null and reviewed->>'task_type' <> task->>'task_type' then return 'fail'; end if;
    if (reviewed->>'prep_seconds' is not null and reviewed->>'prep_seconds' is distinct from task->>'prep_seconds')
      or (reviewed->>'response_seconds' is not null and reviewed->>'response_seconds' is distinct from task->>'response_seconds')
      or (reviewed->>'time_minutes' is not null and reviewed->>'time_minutes' is distinct from task->>'time_minutes')
    then return 'fail'; end if;
    noted := noted or reviewed->>'verdict' <> 'pass';
  end loop;
  return case when noted then 'pass_with_notes' else 'pass' end;
end $$;

create table public.sw_exam_reviews (
  id uuid primary key references public.sw_exam_revisions(id) on delete cascade,
  independent_status text not null check (independent_status in ('pending','fail','pass','pass_with_notes')),
  evidence jsonb,
  admin_status text not null default 'pending' check (admin_status in ('pending','approved')),
  check (admin_status <> 'approved' or independent_status in ('pass','pass_with_notes'))
);

alter table public.sw_exam_revisions enable row level security;
alter table public.sw_exam_reviews enable row level security;
revoke all on public.sw_exam_revisions, public.sw_exam_reviews, public.sw_exam_members from public, anon, authenticated;
grant select on public.sw_exam_revisions, public.sw_exam_members to anon, authenticated;
grant select on public.sw_exam_reviews to authenticated;
grant update (admin_status) on public.sw_exam_reviews to authenticated;
revoke all on public.sw_exam_revisions, public.sw_exam_reviews from service_role;
grant select on public.sw_exam_revisions, public.sw_exam_reviews to service_role;
grant select on public.sw_exam_members to service_role;

create policy "visible SW revision" on public.sw_exam_revisions for select to anon, authenticated using (
  (select public.has_role('admin')) or exists (
    select 1 from public.tests t where t.id = test_id and t.sw_revision_id = sw_exam_revisions.id and t.is_published
      and public.sw_media_ready(sw_exam_revisions.id)
  )
);
create policy "owner historical SW revision" on public.sw_exam_revisions for select to authenticated using (
  exists (select 1 from public.test_attempts a where a.sw_revision_id=sw_exam_revisions.id
    and a.test_id=sw_exam_revisions.test_id and a.user_id=(select auth.uid()))
);
-- Recheck readiness on reads as well as publication. A missing/changed Storage
-- object hides the active exam from new learners until repaired. Historical
-- owners retain their pinned revision and parent metadata independently.
drop policy "public read" on public.tests;
create policy "public read" on public.tests for select to anon,authenticated using (
  (select public.has_role('admin')) or (is_published and
    (exam_type <> 'toeic_sw' or public.sw_media_ready(sw_revision_id)))
);
create policy "owner historical SW parent" on public.tests for select to authenticated using (
  exam_type='toeic_sw' and exists (select 1 from public.test_attempts a
    where a.test_id=tests.id and a.user_id=(select auth.uid()))
);
create policy "admin SW reviews" on public.sw_exam_reviews for select to authenticated
  using ((select public.has_role('admin')));
create policy "admin SW approval" on public.sw_exam_reviews for update to authenticated
  using ((select public.has_role('admin'))) with check ((select public.has_role('admin')));

-- Set-specific copies previously imported as standalone tasks must not bypass
-- the native revision gate. Non-set practice tasks preserve existing visibility.
drop policy if exists "public read" on public.speaking_tasks;
create policy "public read" on public.speaking_tasks for select to anon, authenticated using (
  slug !~ '^qe-sw-[0-9]+-s[0-9]+$' or (select public.has_role('admin'))
);
drop policy if exists "public read" on public.writing_tasks;
create policy "public read" on public.writing_tasks for select to anon, authenticated using (
  slug !~ '^qe-sw-[0-9]+-w[0-9]+$' or (select public.has_role('admin'))
);

-- Snapshots cannot be edited in place, even after approval.
create function public.sw_immutable_revision() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'SW revisions are immutable; insert a new revision';
end $$;
create trigger sw_immutable_revision before update on public.sw_exam_revisions
for each row execute function public.sw_immutable_revision();

create function public.sw_check_review() returns trigger
language plpgsql set search_path = '' as $$
declare
  r public.sw_exam_revisions%rowtype;
  v_slug text;
begin
  select * into strict r from public.sw_exam_revisions where id = new.id;
  select t.slug into strict v_slug from public.tests t where t.id = r.test_id for update;
  if new.independent_status is distinct from public.sw_review_status(v_slug,r.revision,r.task_payload::jsonb,new.evidence,r.manifest_sha256,r.requires_manifest_review) then
    raise exception 'SW independent review does not match the exact revision';
  end if;
  if tg_op = 'UPDATE' then
    if new.id <> old.id then raise exception 'SW review identity is immutable'; end if;
    if new.evidence is distinct from old.evidence and new.admin_status <> 'pending' then
      raise exception 'Changed SW evidence requires new admin approval';
    end if;
    if exists (select 1 from public.tests t where t.id = r.test_id and t.sw_revision_id = r.id and t.is_published)
      and (new.admin_status <> 'approved' or new.evidence is distinct from old.evidence) then
      raise exception 'Unpublish SW exam before changing its approved review';
    end if;
  end if;
  return new;
end $$;
create trigger sw_check_review before insert or update on public.sw_exam_reviews
for each row execute function public.sw_check_review();

-- A published active revision must keep its approval evidence.
create function public.sw_protect_review_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.tests t join public.sw_exam_revisions r on r.test_id=t.id where r.id=old.id for update of t;
  if exists (select 1 from public.tests t where t.sw_revision_id = old.id and t.is_published) then
    raise exception 'Unpublish SW exam before deleting its review';
  end if;
  return old;
end $$;
create trigger sw_protect_review_delete before delete on public.sw_exam_reviews
for each row execute function public.sw_protect_review_delete();

create function public.sw_gate_test() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.exam_type = 'toeic_sw' and
     (new.exam_type <> old.exam_type or new.slug <> old.slug) then
    raise exception 'SW parent identity is immutable';
  end if;
  if new.exam_type = 'toeic_sw' then
    if tg_op = 'UPDATE' and new.sw_revision_id is distinct from old.sw_revision_id and new.is_published then
      raise exception 'A changed SW revision must first be a draft';
    end if;
    if new.total_questions <> 19 or new.duration_minutes <> 80 then raise exception 'SW parent requires 19 tasks and 80 minutes'; end if;
    if exists (select 1 from public.questions q where q.test_id = new.id)
      or exists (select 1 from public.question_groups g where g.test_id = new.id) then
      raise exception 'SW parents cannot contain objective questions or groups';
    end if;
    if new.sw_revision_id is not null and not exists (
      select 1 from public.sw_exam_revisions r where r.id=new.sw_revision_id and r.test_id=new.id
        and r.manifest_payload::jsonb->>'slug'=new.slug
        and (r.manifest_payload::jsonb->>'difficulty')::int=new.difficulty
        and new.sections='[{"key":"speaking","title":"Speaking","count":11,"minutes":20},{"key":"writing","title":"Writing","count":8,"minutes":60}]'::jsonb
        and exists (select 1 from public.content_sources s where s.id=new.source_id and s.key='original')
    ) then raise exception 'SW revision must match parent slug'; end if;
    if new.is_published and not exists (
      select 1 from public.sw_exam_revisions r join public.sw_exam_reviews v on v.id = r.id
      where r.id = new.sw_revision_id and r.test_id = new.id
        and r.manifest_payload::jsonb->>'slug' = new.slug
        and v.independent_status in ('pass','pass_with_notes') and v.admin_status = 'approved'
    ) then raise exception 'SW publication requires exact independent review and admin approval'; end if;
    if new.is_published and not public.sw_media_ready(new.sw_revision_id) then
      raise exception 'SW publication requires all 14 revision-bound media assets';
    end if;
  end if;
  return new;
end $$;
create trigger sw_gate_test before insert or update on public.tests
for each row execute function public.sw_gate_test();

-- Use a definer trigger because draft parents are intentionally invisible to
-- learners. The row lock serializes new attempts against revision changes.
create function public.sw_pin_attempt() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  parent public.tests%rowtype;
begin
  if tg_op='UPDATE' then
    if old.sw_revision_id is not null or new.sw_revision_id is not null or exists (
      select 1 from public.tests where id in (old.test_id,new.test_id) and exam_type='toeic_sw'
    ) then
      if new.test_id is distinct from old.test_id or new.user_id is distinct from old.user_id
        or new.sw_revision_id is distinct from old.sw_revision_id then
        raise exception 'SW attempt identity and revision are immutable';
      end if;
    end if;
    return new;
  end if;
  select * into strict parent from public.tests where id=new.test_id for share;
  if parent.exam_type='toeic_sw' then
    if not parent.is_published or parent.sw_revision_id is null
      or not public.sw_media_ready(parent.sw_revision_id) then
      raise exception 'SW attempts require a published media-ready revision';
    end if;
    if new.sw_revision_id is not null and new.sw_revision_id<>parent.sw_revision_id then
      raise exception 'SW attempt must start on the active revision';
    end if;
    new.sw_revision_id := parent.sw_revision_id;
  elsif new.sw_revision_id is not null then
    raise exception 'Only SW attempts may have an SW revision';
  end if;
  return new;
end $$;
create trigger sw_pin_attempt before insert or update of test_id,user_id,sw_revision_id on public.test_attempts
for each row execute function public.sw_pin_attempt();
revoke execute on function public.sw_pin_attempt() from public,anon,authenticated;

create function public.sw_reject_objective_child() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.tests t where t.id=new.test_id for update;
  if exists (select 1 from public.tests t where t.id = new.test_id and t.exam_type = 'toeic_sw') then
    raise exception 'SW tasks belong to native revision membership';
  end if;
  return new;
end $$;
create trigger sw_reject_questions before insert or update of test_id on public.questions
for each row execute function public.sw_reject_objective_child();
create trigger sw_reject_groups before insert or update of test_id on public.question_groups
for each row execute function public.sw_reject_objective_child();

-- Transactional, retry-safe import. All source fields and the rubric manifest
-- are preserved; a new content/spec revision always becomes an unpublished draft.
create function public.seed_sw_draft(p_tasks text, p_manifest text, p_review jsonb default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := p_manifest::jsonb;
  tasks jsonb := p_tasks::jsonb;
  v_slug text := m->>'slug';
  v_revision text := encode(sha256(convert_to(p_tasks,'UTF8')),'hex');
  v_spec_hash text := encode(sha256(convert_to(p_manifest,'UTF8')),'hex');
  parent public.tests%rowtype;
  v_revision_id uuid;
  section text;
  idx int;
  n int;
  item jsonb;
  spec jsonb;
  expected_type text;
  review_status text;
  v_requires_manifest_review boolean;
begin
  if v_slug is null or v_slug !~ '^qe-sw-[0-9]{3}$'
    or m->>'exam_type' is distinct from 'toeic_sw' or m->>'source' is distinct from 'original'
    or m->>'revision' is distinct from v_revision or m->>'total_tasks' is distinct from '19'
    or m->'official_section_minutes' is distinct from '{"speaking":20,"writing":60}'::jsonb
    or coalesce((m->>'difficulty')::int,0) not between 2 and 4
    or jsonb_array_length(tasks) is distinct from 2 or jsonb_array_length(tasks->0) is distinct from 11 or jsonb_array_length(tasks->1) is distinct from 8
    or jsonb_array_length(m->'speaking'->'tasks') is distinct from 11
    or jsonb_array_length(m->'writing'->'tasks') is distinct from 8
    or m->'speaking'->'shared_information_read_seconds' is distinct from '45'::jsonb
    or m->'speaking'->'shared_information_questions' is distinct from '[8,9,10]'::jsonb
    or m->'speaking'->'repeat_question' is distinct from '10'::jsonb
    or m->'writing'->'shared_picture_minutes' is distinct from '8'::jsonb
    or m->'writing'->'shared_picture_questions' is distinct from '[1,2,3,4,5]'::jsonb
    or m->'writing'->'individual_practice_allocation_minutes' is distinct from '[1,2,1,2,2]'::jsonb
  then raise exception 'Invalid SW revision or blueprint'; end if;
  for idx in 0..1 loop
    section := case idx when 0 then 'speaking' else 'writing' end;
    for n in 1..(case idx when 0 then 11 else 8 end) loop
      item := tasks->idx->(n-1);
      spec := m->section->'tasks'->(n-1);
      expected_type := case idx when 0 then
        (array['read_aloud','read_aloud','describe_picture','describe_picture','respond_questions','respond_questions','respond_questions','respond_info','respond_info','respond_info','express_opinion'])[n]
        else (array['sentence_picture','sentence_picture','sentence_picture','sentence_picture','sentence_picture','respond_email','respond_email','opinion_essay'])[n] end;
      if item->>'slug' is distinct from (v_slug || (case idx when 0 then '-s' else '-w' end) || lpad(n::text,2,'0'))
        or item->>'task_type' is distinct from expected_type
        or item->>'source' is distinct from 'original'
        or spec->>'slug' is distinct from item->>'slug' or spec->>'type' is distinct from expected_type
        or spec->>'number' is distinct from n::text
        or coalesce(btrim(item->>'title'),'') = ''
        or coalesce(btrim(item->>'prompt'),'') = '' or coalesce(btrim(item->>'sample_answer'),'') = ''
        or coalesce(btrim(item->>'tips_md'),'') = ''
        or jsonb_typeof(spec->'rubric'->'criteria') is distinct from 'array'
        or jsonb_array_length(spec->'rubric'->'criteria') < 1
        or exists (select 1 from jsonb_array_elements(spec->'rubric'->'criteria') c(value)
          where jsonb_typeof(c.value) <> 'string' or btrim(c.value #>> '{}')='')
        or spec->'rubric'->>'max' is distinct from (case when expected_type in ('express_opinion','opinion_essay') then '5' when expected_type='sentence_picture' then '3' when expected_type='respond_email' then '4' else '3' end)
        or coalesce(btrim(spec->'rubric'->>'guide'),'') = ''
      then raise exception 'Invalid SW task % %',section,n; end if;
      if expected_type in ('describe_picture','sentence_picture') and
        (jsonb_typeof(item->'image_description') is distinct from 'string' or coalesce(btrim(item->>'image_description'),'')='')
        then raise exception 'Missing SW picture stimulus'; end if;
      if expected_type='sentence_picture' and
        (jsonb_typeof(item->'keywords') is distinct from 'array'
          or jsonb_array_length(item->'keywords') is distinct from 2
          or item->'keywords'->0 = item->'keywords'->1
          or exists (select 1 from jsonb_array_elements(item->'keywords') k(value)
            where jsonb_typeof(k.value)<>'string' or btrim(k.value #>> '{}')=''))
        then raise exception 'Invalid SW picture keywords'; end if;
      if idx = 0 and (item->>'prep_seconds' is distinct from ((array[45,45,45,45,3,3,3,3,3,3,45])[n])::text
        or item->>'response_seconds' is distinct from ((array[45,45,30,30,15,15,30,15,15,30,60])[n])::text
        or spec->>'prep_seconds' is distinct from item->>'prep_seconds'
        or spec->>'response_seconds' is distinct from item->>'response_seconds') then raise exception 'Invalid SW speaking timing'; end if;
      if idx = 1 and (item->>'time_minutes' is distinct from ((array[1,2,1,2,2,10,10,30])[n])::text
        or spec->>'time_minutes' is distinct from item->>'time_minutes') then raise exception 'Invalid SW writing timing'; end if;
    end loop;
  end loop;
  insert into public.tests (slug,title,collection,exam_type,difficulty,total_questions,duration_minutes,sections,is_published,source_id)
  values (v_slug,'TOEIC Speaking & Writing ' || right(v_slug,3),'QEnglishIT 2026','toeic_sw',(m->>'difficulty')::int,19,80,
    '[{"key":"speaking","title":"Speaking","count":11,"minutes":20},{"key":"writing","title":"Writing","count":8,"minutes":60}]',
    false,(select id from public.content_sources where key = 'original'))
  on conflict (slug) do nothing;
  select * into strict parent from public.tests t where t.slug = v_slug for update;
  if parent.exam_type <> 'toeic_sw' then raise exception 'SW slug collides with another exam'; end if;
  if not exists (select 1 from public.content_sources s where s.id=parent.source_id and s.key='original') then
    raise exception 'Seed original content source first';
  end if;
  -- A legacy review identifies the task hash only. A subsequent manifest-only
  -- revision requires an independent review explicitly identifying the new spec.
  insert into public.sw_exam_revisions(test_id,revision,manifest_sha256,task_payload,manifest_payload,requires_manifest_review)
  values(parent.id,v_revision,v_spec_hash,p_tasks,p_manifest,
    exists (select 1 from public.sw_exam_revisions r where r.test_id=parent.id and r.revision=v_revision and r.manifest_sha256<>v_spec_hash))
  on conflict (test_id,revision,manifest_sha256) do nothing;
  select r.id,r.requires_manifest_review into strict v_revision_id,v_requires_manifest_review from public.sw_exam_revisions r
    where r.test_id=parent.id and r.revision=v_revision and r.manifest_sha256=v_spec_hash;
  if parent.sw_revision_id is distinct from v_revision_id then
    update public.tests set sw_revision_id=v_revision_id,is_published=false,difficulty=(m->>'difficulty')::int,
      total_questions=19,duration_minutes=80,
      sections='[{"key":"speaking","title":"Speaking","count":11,"minutes":20},{"key":"writing","title":"Writing","count":8,"minutes":60}]'::jsonb
      where id=parent.id;
  end if;
  review_status := public.sw_review_status(v_slug,v_revision,tasks,p_review,v_spec_hash,v_requires_manifest_review);
  -- Stale evidence never replaces a valid review. Exact changed evidence resets approval.
  insert into public.sw_exam_reviews(id,independent_status,evidence)
  values(v_revision_id,review_status,case when review_status='pending' then null else p_review end)
  on conflict(id) do update set independent_status=excluded.independent_status,evidence=excluded.evidence,admin_status='pending'
    where excluded.independent_status <> 'pending' and public.sw_exam_reviews.evidence is distinct from excluded.evidence;
  return parent.id;
end $$;
revoke execute on function public.seed_sw_draft(text,text,jsonb) from public, anon, authenticated;
grant execute on function public.seed_sw_draft(text,text,jsonb) to service_role;
commit;
