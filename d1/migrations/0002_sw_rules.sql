-- Integrity rules of the native SW exams (ported from the Postgres triggers).
CREATE TRIGGER sw_revision_immutable BEFORE UPDATE ON sw_exam_revisions
BEGIN SELECT RAISE(ABORT, 'SW revisions are immutable; insert a new revision'); END;

CREATE TRIGGER sw_review_changed BEFORE UPDATE ON sw_exam_reviews
WHEN NEW.id <> OLD.id
  OR (NEW.evidence IS NOT OLD.evidence AND NEW.admin_status <> 'pending')
  OR ((NEW.admin_status <> 'approved' OR NEW.evidence IS NOT OLD.evidence)
      AND EXISTS (SELECT 1 FROM tests t WHERE t.sw_revision_id = OLD.id AND t.is_published = 1))
BEGIN SELECT RAISE(ABORT, 'Unpublish the SW exam before changing its approved review; changed evidence needs a new approval'); END;

CREATE TRIGGER sw_review_deleted BEFORE DELETE ON sw_exam_reviews
WHEN EXISTS (SELECT 1 FROM tests t WHERE t.sw_revision_id = OLD.id AND t.is_published = 1)
BEGIN SELECT RAISE(ABORT, 'Unpublish the SW exam before deleting its review'); END;

CREATE TRIGGER tests_sw_insert BEFORE INSERT ON tests
WHEN NEW.exam_type = 'toeic_sw' AND NEW.is_published = 1
BEGIN SELECT RAISE(ABORT, 'SW exams start as drafts'); END;

CREATE TRIGGER tests_sw_update BEFORE UPDATE OF exam_type, slug, sw_revision_id, is_published, total_questions, duration_minutes ON tests
WHEN OLD.exam_type = 'toeic_sw' OR NEW.exam_type = 'toeic_sw'
BEGIN
  SELECT RAISE(ABORT, 'SW parent identity is immutable') WHERE NEW.exam_type <> OLD.exam_type OR NEW.slug <> OLD.slug;
  SELECT RAISE(ABORT, 'SW parent requires 19 tasks and 80 minutes') WHERE NEW.total_questions <> 19 OR NEW.duration_minutes <> 80;
  SELECT RAISE(ABORT, 'A changed SW revision must first be a draft') WHERE NEW.sw_revision_id IS NOT OLD.sw_revision_id AND NEW.is_published = 1;
  SELECT RAISE(ABORT, 'SW revision must match its parent') WHERE NEW.sw_revision_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM sw_exam_revisions r WHERE r.id = NEW.sw_revision_id AND r.test_id = NEW.id AND json_extract(r.manifest_payload, '$.slug') = NEW.slug);
  SELECT RAISE(ABORT, 'SW publication requires an approved independent review') WHERE NEW.is_published = 1 AND NOT EXISTS (
    SELECT 1 FROM sw_exam_reviews v WHERE v.id = NEW.sw_revision_id AND v.independent_status IN ('pass','pass_with_notes') AND v.admin_status = 'approved');
  SELECT RAISE(ABORT, 'SW publication requires all 14 media files') WHERE NEW.is_published = 1 AND OLD.is_published = 0
    AND (SELECT coalesce(sum(m.ready), 0) FROM sw_exam_media_requirements m WHERE m.revision_id = NEW.sw_revision_id) <> 14;
END;

CREATE TRIGGER sw_no_questions BEFORE INSERT ON questions
WHEN EXISTS (SELECT 1 FROM tests t WHERE t.id = NEW.test_id AND t.exam_type = 'toeic_sw')
BEGIN SELECT RAISE(ABORT, 'SW tasks belong to a native revision'); END;
CREATE TRIGGER sw_no_groups BEFORE INSERT ON question_groups
WHEN EXISTS (SELECT 1 FROM tests t WHERE t.id = NEW.test_id AND t.exam_type = 'toeic_sw')
BEGIN SELECT RAISE(ABORT, 'SW tasks belong to a native revision'); END;

-- New attempts start on the published revision and stay pinned to it.
CREATE TRIGGER sw_attempt_start BEFORE INSERT ON test_attempts
WHEN NEW.sw_revision_id IS NOT NULL OR EXISTS (SELECT 1 FROM tests t WHERE t.id = NEW.test_id AND t.exam_type = 'toeic_sw')
BEGIN
  SELECT RAISE(ABORT, 'SW attempts must start on the published revision') WHERE NOT EXISTS (
    SELECT 1 FROM tests t WHERE t.id = NEW.test_id AND t.exam_type = 'toeic_sw' AND t.is_published = 1 AND t.sw_revision_id = NEW.sw_revision_id);
END;
CREATE TRIGGER sw_attempt_pinned BEFORE UPDATE OF test_id, user_id, sw_revision_id ON test_attempts
WHEN NEW.test_id <> OLD.test_id OR NEW.user_id <> OLD.user_id OR NEW.sw_revision_id IS NOT OLD.sw_revision_id
BEGIN SELECT RAISE(ABORT, 'Attempt identity is immutable'); END;
