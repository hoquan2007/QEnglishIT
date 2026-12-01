import test from 'node:test';
import assert from 'node:assert/strict';
import { inventorySwDrafts } from '../seed-sw.mjs';
import { swMediaJobs } from './tts-sw.mjs';

test('SW media jobs bind all picture and examiner prompts to the exact revision', () => {
  const { drafts } = inventorySwDrafts();
  assert.ok(drafts.length >= 8);
  const { pictures, examinerAudio } = swMediaJobs(drafts);
  assert.equal(pictures.length, drafts.length * 7);
  assert.equal(examinerAudio.length, drafts.length * 7);
  assert.equal(new Set([...pictures, ...examinerAudio].map(job => job.path)).size, drafts.length * 14);
  for (const draft of drafts) {
    const [speaking, writing] = JSON.parse(draft.taskPayload);
    const base = `sw/${draft.slug}/${draft.revision}/${draft.manifestSha256}/`;
    const imageJobs = pictures.filter(job => job.test_slug === draft.slug);
    const soundJobs = examinerAudio.filter(job => job.test_slug === draft.slug);
    assert.deepEqual(imageJobs.map(job => job.task_slug), [...speaking, ...writing]
      .filter(task => task.image_description).map(task => task.slug));
    for (const job of imageJobs) {
      const task = [...speaking, ...writing].find(task => task.slug === job.task_slug);
      assert.equal(job.scene, task.image_description);
      assert.equal(job.path, `${base}${task.slug}.webp`);
      assert.equal(job.manifest_sha256, draft.manifestSha256);
    }
    assert.deepEqual(soundJobs.map(job => job.task_slug), speaking.slice(4).map(task => task.slug));
    for (const [index, job] of soundJobs.entries()) {
      const task = speaking[index + 4];
      assert.equal(job.path, `${base}${task.slug}.mp3`);
      assert.equal(job.revision, draft.revision);
      assert.equal(job.manifest_sha256, draft.manifestSha256);
      assert.equal(job.playback_count, index === 5 ? 2 : 1);
      if ([3, 4, 5].includes(index)) {
        assert.equal(job.transcript, task.prompt.split('\n').at(-1).replace(/^Caller:\s*/, '').trim());
        assert.doesNotMatch(job.transcript, /Caller:|\|/);
      } else if (index === 1 || index === 2) {
        const intro = speaking[4].prompt.match(/^([^.!?]+[.!?])\s+/)[1];
        assert.equal(job.transcript, task.prompt.slice(intro.length).trim());
      } else {
        assert.equal(job.transcript, task.prompt);
      }
    }
  }
});
