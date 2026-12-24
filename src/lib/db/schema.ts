// Column types, keys and relations of the D1 tables (see d1/migrations/).
// Imported by the Worker, the browser client types and the Node content scripts,
// so keep this file free of runtime imports and path aliases.

/** text | int | real | bool (0/1) | json (text) | ts (ISO-8601 UTC text) | date (YYYY-MM-DD) */
export type ColumnType = "text" | "int" | "real" | "bool" | "json" | "ts" | "date";
export type TableDef = {
  columns: Record<string, ColumnType>;
  pk: string[];
  /** column → [table, column] */
  fk: Record<string, [string, string]>;
};

/** "a b:int c:json" → { a: "text", b: "int", c: "json" } */
function cols(spec: string): Record<string, ColumnType> {
  return Object.fromEntries(spec.trim().split(/\s+/).map((c) => {
    const [name, type] = c.split(":");
    return [name, (type ?? "text") as ColumnType];
  }));
}
const t = (spec: string, fk: Record<string, [string, string]> = {}, pk = ["id"]): TableDef => ({ columns: cols(spec), pk, fk });

export const TABLES: Record<string, TableDef> = {
  profiles: t("id display_name avatar_url target_score:int xp:int streak:int longest_streak:int last_study_date:date referral_code referred_by created_at:ts"),
  user_roles: t("user_id role", {}, ["user_id", "role"]),

  content_sources: t("id key title url license attribution notes"),
  tests: t("id slug title collection description duration_minutes:int total_questions:int attempts_count:int sort_order:int is_published:bool created_at:ts exam_type level difficulty:int cefr tags:json sections:json source_id sw_revision_id"),
  question_groups: t("id test_id part:int group_order:int passage passage_vi transcript transcript_vi image_url image_description audio_url section instructions audio_duration_seconds:int source_id", { test_id: ["tests", "id"] }),
  questions: t("id test_id group_id part:int number:int question_text options:json correct_answer explanation translation tags:json question_type answer_data:json difficulty:int skill_tags:json fingerprint source_id", { test_id: ["tests", "id"], group_id: ["question_groups", "id"] }),
  test_attempts: t("id user_id test_id mode parts:json answers:json status correct_listening:int correct_reading:int score_listening:int score_reading:int total_score:int time_spent_seconds:int started_at:ts submitted_at:ts sw_revision_id", { test_id: ["tests", "id"] }),

  grammar_topics: t("id slug title title_vi level category difficulty sort_order:int summary lecture_md examples:json tips_md is_published:bool source_id"),
  grammar_questions: t("id topic_id kind sort_order:int question_text options:json correct_answer explanation source_id", { topic_id: ["grammar_topics", "id"] }),

  vocab_collections: t("id slug family title description level color sort_order:int source_id"),
  vocab_words: t("id word ipa pos meaning_vi definition_en example_en example_vi cefr image_url lemma ipa_us ipa_uk audio_us_url audio_uk_url syllables stress:int frequency_rank:int word_family:json synonyms:json antonyms:json collocations:json examples:json topics:json lists:json register reviewed:bool source_id"),
  vocab_lessons: t("id collection_id slug title title_vi day_number:int sort_order:int source_id", { collection_id: ["vocab_collections", "id"] }),
  vocab_lesson_words: t("lesson_id word_id sort_order:int", { lesson_id: ["vocab_lessons", "id"], word_id: ["vocab_words", "id"] }, ["lesson_id", "word_id"]),
  user_vocab_progress: t("user_id word_id ease:real interval_days:int reps:int lapses:int due_at:ts status updated_at:ts", { word_id: ["vocab_words", "id"] }, ["user_id", "word_id"]),
  vocabulary_sets: t("id user_id title description created_at:ts"),
  vocabulary_set_items: t("set_id word_id added_at:ts", { set_id: ["vocabulary_sets", "id"], word_id: ["vocab_words", "id"] }, ["set_id", "word_id"]),
  user_vocabulary_cart: t("user_id word_id added_at:ts", { word_id: ["vocab_words", "id"] }, ["user_id", "word_id"]),

  reading_passages: t("id slug title level passage_type paragraphs:json questions:json vocabulary:json sort_order:int source_id"),
  listening_lessons: t("id slug kind title level topic segments:json sort_order:int source_id audio_url audio_duration_seconds:int"),
  listening_check_progress: t("user_id item_key correct:bool attempts:int updated_at:ts", {}, ["user_id", "item_key"]),
  speaking_tasks: t("id slug task_type title prompt image_description prep_seconds:int response_seconds:int sample_answer tips_md sort_order:int source_id"),
  writing_tasks: t("id slug task_type title prompt keywords:json image_description time_minutes:int sample_answer tips_md sort_order:int source_id"),
  practice_submissions: t("id user_id kind task_id content audio_path feedback:json created_at:ts"),
  pronunciation_lessons: t("id slug symbol kind title description_md example_words:json minimal_pairs:json practice_sentences:json audio_url sort_order:int source_id"),
  phrases: t("id kind phrase meaning_vi definition_en examples:json level topics:json audio_url source_id"),
  irregular_verbs: t("base past past_participle meaning_vi ipa:json level source_id", {}, ["base"]),

  courses: t("id slug title description target_score:int cover_url sort_order:int source_id"),
  course_lessons: t("id course_id slug title lesson_type video_url content_md link_href duration_minutes:int sort_order:int source_id", { course_id: ["courses", "id"] }),
  blog_posts: t("id slug title excerpt content_md cover_url category tags:json views:int published_at:ts source_id"),
  documents: t("id slug title description category file_type file_url content_md downloads:int created_at:ts source_id"),

  study_sessions: t("id user_id activity ref_id correct:int total:int xp:int duration_seconds:int created_at:ts"),
  user_progress: t("user_id item_type item_id status score:int updated_at:ts", {}, ["user_id", "item_type", "item_id"]),
  user_feedback: t("id user_id kind question_id page_url message status created_at:ts"),
  feedback_messages: t("id user_id feedback_id from_admin:bool body read_at:ts created_at:ts", { feedback_id: ["user_feedback", "id"] }),
  student_reviews: t("id user_id display_name score_before:int score_after:int rating:int content is_approved:bool created_at:ts"),
  referral_events: t("id code event user_id created_at:ts"),

  media_assets: t("id bucket path kind owner_table owner_id duration_seconds:real bytes:int voice generator created_at:ts source_id"),
  media_clips: t("path pack start:int bytes:int", {}, ["path"]),
  content_qa: t("id item_table item_id check_name status detail created_at:ts"),
  sw_exam_revisions: t("id test_id revision manifest_sha256 task_payload manifest_payload requires_manifest_review:bool created_at:ts", { test_id: ["tests", "id"] }),
  sw_exam_reviews: t("id independent_status evidence:json admin_status"),
  /** View: the 14 media files each SW revision needs, and whether each one is registered. */
  sw_exam_media_requirements: t("id revision_id test_id task_slug kind path ready:bool"),
};

/** Tables whose `id` is a generated UUID when the caller does not supply one. */
export const hasGeneratedId = (table: string) =>
  TABLES[table].pk.length === 1 && TABLES[table].pk[0] === "id" && !["profiles", "sw_exam_reviews"].includes(table);
