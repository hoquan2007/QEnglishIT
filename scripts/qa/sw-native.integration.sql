-- Run ONLY on a disposable local Supabase DB, after migration 0006 and
-- importing the offline seed for qe-sw-001. All test mutations roll back.
begin;

do $$
declare
  t public.tests%rowtype;
  r public.sw_exam_revisions%rowtype;
  v public.sw_exam_reviews%rowtype;
begin
  select * into strict t from public.tests where slug='qe-sw-001';
  select * into strict r from public.sw_exam_revisions where id=t.sw_revision_id;
  select * into strict v from public.sw_exam_reviews where id=r.id;
  if t.is_published or v.admin_status <> 'pending' or v.independent_status not in ('pass','pass_with_notes') then
    raise exception 'Expected a freshly imported, independently reviewed SW001 draft';
  end if;
  if has_function_privilege('anon','public.seed_sw_draft(text,text,jsonb)','EXECUTE')
    or has_function_privilege('authenticated','public.seed_sw_draft(text,text,jsonb)','EXECUTE')
    or not has_function_privilege('service_role','public.seed_sw_draft(text,text,jsonb)','EXECUTE') then
    raise exception 'Incorrect seed RPC privileges';
  end if;
  if public.seed_sw_draft(r.task_payload,r.manifest_payload,v.evidence) <> t.id
    or public.seed_sw_draft(r.task_payload,r.manifest_payload,null) <> t.id then
    raise exception 'Idempotent seed changed parent identity';
  end if;
  if (select sw_revision_id from public.tests where id=t.id) <> r.id
    or (select count(*) from public.sw_exam_members where revision_id=r.id and section='speaking') <> 11
    or (select count(*) from public.sw_exam_members where revision_id=r.id and section='writing') <> 8
    or (select count(distinct task_slug) from public.sw_exam_members where revision_id=r.id) <> 19
    or (select independent_status from public.sw_exam_reviews where id=r.id) <> v.independent_status then
    raise exception 'Membership, review or revision drift on retry';
  end if;
  begin
    update public.tests set is_published=true where id=t.id;
    raise exception 'TEST FAILURE: unapproved SW exam was published';
  exception when raise_exception then
    if sqlerrm not like 'SW publication requires%' then raise; end if;
  end;
  begin
    insert into public.question_groups(test_id,part,group_order) values(t.id,1,1);
    raise exception 'TEST FAILURE: objective child was accepted';
  exception when raise_exception then
    if sqlerrm not like 'SW tasks belong%' then raise; end if;
  end;
  begin
    update public.sw_exam_revisions set task_payload=task_payload where id=r.id;
    raise exception 'TEST FAILURE: mutable snapshot';
  exception when raise_exception then
    if sqlerrm not like 'SW revisions are immutable%' then raise; end if;
  end;
end $$;

-- Test the learner role against the real RLS policies.
insert into auth.users(id,email,raw_user_meta_data)
values ('00000000-0000-4000-8000-000000000601','sw-local-learner@example.invalid','{}'),
       ('00000000-0000-4000-8000-000000000602','sw-local-admin@example.invalid','{}'),
       ('00000000-0000-4000-8000-000000000603','sw-local-other@example.invalid','{}');
insert into public.user_roles(user_id,role) values ('00000000-0000-4000-8000-000000000602','admin');
select set_config('qe.sw.test_id',id::text,true), set_config('qe.sw.old_revision',sw_revision_id::text,true)
from public.tests where slug='qe-sw-001';

set local role anon;
do $$
begin
  if exists(select 1 from public.tests where slug='qe-sw-001')
    or exists(select 1 from public.sw_exam_members where task_slug like 'qe-sw-001-%')
    or exists(select 1 from public.sw_exam_revisions where manifest_payload::jsonb->>'slug'='qe-sw-001')
    or exists(select 1 from public.speaking_tasks where slug like 'qe-sw-001-%')
    or exists(select 1 from public.writing_tasks where slug like 'qe-sw-001-%') then
    raise exception 'Draft visible to anon';
  end if;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000601',true);
do $$
begin
  if exists(select 1 from public.tests where slug='qe-sw-001')
    or exists(select 1 from public.sw_exam_members where task_slug like 'qe-sw-001-%')
    or exists(select 1 from public.sw_exam_reviews) then
    raise exception 'Draft or review evidence visible to learner';
  end if;
  update public.sw_exam_reviews set admin_status='approved';
  if found then raise exception 'Learner modified admin review'; end if;
  begin
    insert into public.test_attempts(user_id,test_id,mode,sw_revision_id)
    values(auth.uid(),current_setting('qe.sw.test_id')::uuid,'exam',current_setting('qe.sw.old_revision')::uuid);
    raise exception 'TEST FAILURE: learner inserted draft attempt';
  exception when raise_exception then
    if sqlerrm not like 'SW attempts require%' then raise; end if;
  end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000602',true);
do $$
declare rid uuid;
begin
  select sw_revision_id into strict rid from public.tests where slug='qe-sw-001';
  update public.sw_exam_reviews set admin_status='approved' where id=rid;
  if not found then raise exception 'Admin approval unavailable'; end if;
  begin
    update public.tests set is_published=true where slug='qe-sw-001';
    raise exception 'TEST FAILURE: admin published without media';
  exception when raise_exception then
    if sqlerrm not like 'SW publication requires all 14%' then raise; end if;
  end;
end $$;
reset role;

-- Local-only fixture metadata emulates successful Storage uploads. Neither
-- these rows nor the migration can prove physical file bytes or image quality.
do $$
declare rid uuid := current_setting('qe.sw.old_revision')::uuid;
begin
  if (select count(*) from public.sw_exam_media_requirements where revision_id=rid and kind='image')<>7
    or (select count(*) from public.sw_exam_media_requirements where revision_id=rid and kind='audio')<>7 then
    raise exception 'Incorrect exact media membership';
  end if;
  insert into public.media_assets(bucket,path,kind,bytes,duration_seconds)
    select 'media',path,kind,100,case when kind='audio' then 5 end
    from public.sw_exam_media_requirements where revision_id=rid;
  if public.sw_media_ready(rid) then raise exception 'Metadata-only assets accepted'; end if;
  insert into storage.objects(bucket_id,name,metadata)
    select 'media',replace(path,'/'||(select manifest_sha256 from public.sw_exam_revisions where id=rid)||'/', '/wrong-manifest/'),
      jsonb_build_object('size',100,'mimetype',case when kind='image' then 'image/webp' else 'audio/mpeg' end)
    from public.sw_exam_media_requirements where revision_id=rid;
  if public.sw_media_ready(rid) then raise exception 'Wrong manifest objects accepted'; end if;
  insert into storage.objects(bucket_id,name,metadata)
    select 'media',path,jsonb_build_object('size',100,'mimetype',case when kind='image' then 'image/webp' else 'audio/mpeg' end)
    from public.sw_exam_media_requirements where revision_id=rid and task_slug<>'qe-sw-001-s11';
  if public.sw_media_ready(rid) then raise exception 'Partial examiner audio accepted'; end if;
  insert into storage.objects(bucket_id,name,metadata)
    select 'media',path,'{"size":100,"mimetype":"image/webp"}'::jsonb
    from public.sw_exam_media_requirements where revision_id=rid and task_slug='qe-sw-001-s11';
  if public.sw_media_ready(rid) then raise exception 'Wrong MIME accepted'; end if;
  update storage.objects set metadata='{"size":99,"mimetype":"audio/mpeg"}'::jsonb
    where name=(select path from public.sw_exam_media_requirements where revision_id=rid and task_slug='qe-sw-001-s11');
  if public.sw_media_ready(rid) then raise exception 'Wrong byte count accepted'; end if;
  update storage.objects set metadata='{"size":100,"mimetype":"audio/mpeg"}'::jsonb
    where name=(select path from public.sw_exam_media_requirements where revision_id=rid and task_slug='qe-sw-001-s11');
  update public.media_assets set duration_seconds=0
    where path=(select path from public.sw_exam_media_requirements where revision_id=rid and task_slug='qe-sw-001-s11');
  if public.sw_media_ready(rid) then raise exception 'Invalid audio duration accepted'; end if;
  update public.media_assets set duration_seconds=5
    where path=(select path from public.sw_exam_media_requirements where revision_id=rid and task_slug='qe-sw-001-s11');
  if not public.sw_media_ready(rid) then raise exception 'Complete exact media rejected'; end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000602',true);
do $$
declare rid uuid := current_setting('qe.sw.old_revision')::uuid;
begin
  update public.tests set is_published=true where slug='qe-sw-001';
  if not found then raise exception 'Admin publication unavailable'; end if;
  begin
    update public.sw_exam_reviews set admin_status='pending' where id=rid;
    raise exception 'TEST FAILURE: revoked approval on published test';
  exception when raise_exception then
    if sqlerrm not like 'Unpublish SW exam before%' then raise; end if;
  end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000601',true);
do $$
declare aid uuid; rid uuid;
begin
  insert into public.test_attempts(user_id,test_id,mode)
    values(auth.uid(),current_setting('qe.sw.test_id')::uuid,'exam') returning id,sw_revision_id into aid,rid;
  if rid is distinct from current_setting('qe.sw.old_revision')::uuid then raise exception 'Attempt did not pin revision'; end if;
  perform set_config('qe.sw.attempt_id',aid::text,true);
  begin
    update public.test_attempts set sw_revision_id=null where id=aid;
    raise exception 'TEST FAILURE: attempt pin erased';
  exception when raise_exception then
    if sqlerrm not like 'SW attempt identity%' then raise; end if;
  end;
  begin
    insert into public.test_attempts(user_id,test_id,mode,sw_revision_id)
    values(auth.uid(),current_setting('qe.sw.test_id')::uuid,'exam','00000000-0000-4000-8000-000000000999');
    raise exception 'TEST FAILURE: arbitrary revision accepted';
  exception when raise_exception then
    if sqlerrm not like 'SW attempt must start%' then raise; end if;
  end;
end $$;
reset role;

set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $$
begin
  if (select count(*) from public.tests where slug='qe-sw-001' and is_published) <> 1
    or (select count(*) from public.sw_exam_members where task_slug like 'qe-sw-001-%') <> 19 then
    raise exception 'Approved active revision unavailable to anon';
  end if;
end $$;
reset role;

-- Missing objects after publication fail closed for public reads and new
-- attempts. Existing owners can still read and update their pinned attempt.
delete from storage.objects where name=(select path from public.sw_exam_media_requirements
  where revision_id=current_setting('qe.sw.old_revision')::uuid and task_slug='qe-sw-001-s11');
set local role anon;
do $$
begin
  if exists(select 1 from public.tests where slug='qe-sw-001')
    or exists(select 1 from public.sw_exam_members where task_slug like 'qe-sw-001-%') then
    raise exception 'Broken media did not hide public exam';
  end if;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000601',true);
do $$
begin
  if (select count(*) from public.sw_exam_members where revision_id=current_setting('qe.sw.old_revision')::uuid)<>19 then
    raise exception 'Historical owner lost pinned content';
  end if;
  update public.test_attempts set answers='{"local":"answer"}' where id=current_setting('qe.sw.attempt_id')::uuid;
  if not found then raise exception 'Historical owner cannot update attempt'; end if;
  begin
    insert into public.test_attempts(user_id,test_id,mode) values(auth.uid(),current_setting('qe.sw.test_id')::uuid,'exam');
    raise exception 'TEST FAILURE: broken media accepted attempt';
  exception when raise_exception then
    if sqlerrm not like 'SW attempts require%' then raise; end if;
  end;
end $$;
reset role;
insert into storage.objects(bucket_id,name,metadata)
select 'media',path,'{"size":100,"mimetype":"audio/mpeg"}'::jsonb from public.sw_exam_media_requirements
where revision_id=current_setting('qe.sw.old_revision')::uuid and task_slug='qe-sw-001-s11';

-- A manifest-only change must create a new draft and require an exact spec review.
do $$
declare
  t public.tests%rowtype;
  r public.sw_exam_revisions%rowtype;
  v public.sw_exam_reviews%rowtype;
  new_manifest text;
  new_rid uuid;
begin
  select * into strict t from public.tests where slug='qe-sw-001';
  select * into strict r from public.sw_exam_revisions where id=t.sw_revision_id;
  select * into strict v from public.sw_exam_reviews where id=r.id;
  new_manifest := left(r.manifest_payload,length(r.manifest_payload)-1)||',"local_integration_revision":true}';
  perform public.seed_sw_draft(r.task_payload,new_manifest,v.evidence);
  select sw_revision_id into strict new_rid from public.tests where id=t.id;
  if new_rid=r.id or (select is_published from public.tests where id=t.id)
    or not (select requires_manifest_review from public.sw_exam_revisions where id=new_rid)
    or (select independent_status from public.sw_exam_reviews where id=new_rid)<>'pending'
    or (select admin_status from public.sw_exam_reviews where id=new_rid)<>'pending' then
    raise exception 'New revision reused stale evidence or publication';
  end if;
  perform public.seed_sw_draft(r.task_payload,new_manifest,
    v.evidence||jsonb_build_object('manifest_sha256',encode(sha256(convert_to(new_manifest,'UTF8')),'hex')));
  if (select independent_status from public.sw_exam_reviews where id=new_rid) not in ('pass','pass_with_notes')
    or (select admin_status from public.sw_exam_reviews where id=new_rid)<>'pending' then
    raise exception 'Exact manifest review did not remain an admin-pending draft';
  end if;
  if public.sw_media_ready(new_rid) then raise exception 'New manifest reused old media'; end if;
  perform set_config('qe.sw.new_revision',new_rid::text,true);
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000601',true);
do $$
begin
  if (select count(*) from public.sw_exam_members where revision_id=current_setting('qe.sw.old_revision')::uuid)<>19
    or exists(select 1 from public.sw_exam_members where revision_id=current_setting('qe.sw.new_revision')::uuid)
    or not exists(select 1 from public.tests where id=current_setting('qe.sw.test_id')::uuid)
    or not exists(select 1 from public.test_attempts where id=current_setting('qe.sw.attempt_id')::uuid
      and sw_revision_id=current_setting('qe.sw.old_revision')::uuid) then
    raise exception 'Historical owner access or draft isolation failed';
  end if;
  begin
    update public.test_attempts set sw_revision_id=current_setting('qe.sw.new_revision')::uuid
      where id=current_setting('qe.sw.attempt_id')::uuid;
    raise exception 'TEST FAILURE: attempt reassigned to new draft';
  exception when raise_exception then
    if sqlerrm not like 'SW attempt identity%' then raise; end if;
  end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000603',true);
do $$
begin
  if exists(select 1 from public.tests where id=current_setting('qe.sw.test_id')::uuid)
    or exists(select 1 from public.sw_exam_members where task_slug like 'qe-sw-001-%')
    or exists(select 1 from public.test_attempts where id=current_setting('qe.sw.attempt_id')::uuid) then
    raise exception 'Another learner accessed historical attempt or revision';
  end if;
end $$;
reset role;

rollback;

