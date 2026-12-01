# TOEIC Speaking & Writing – practice runtime

Routes: /luyen-de-toeic-sw and /luyen-de-toeic-sw/[slug]. The catalog assembles the two original frozen sets from speaking/writing JSON and their manifests, checks the SHA-256 revision, counts, types, order and timing. It does not require seeded database task IDs. The original manifests describe the offline authoring state at freeze time; this runtime adds the integrated route without changing those revisions.

## Timing

Plan §5.1 lists 80 minutes Speaking + 60 minutes Writing. ETS describes Speaking as approximately 20 minutes (11 questions) and Writing as 60 minutes (8 questions). The combined practice budget is 80 minutes, using the following section clocks:

- Speaking: 20-minute maximum including preparation, recording, shared 45-second information preview before Q8–10, and question playback. Q10 plays twice. The task-specific preparation and response periods use the frozen manifests. Browser speech duration varies; question playback has a bounded 25-second window (45 seconds for Q10), and advances when playback completes. These playback windows are local simulation choices. Speaking may finish before its cap.
- Writing: 120 seconds for instructions, 480 seconds shared by Q1–5 (navigation within this group), 600 seconds for Q6, 600 for Q7, and 1800 for Q8. These periods total 3600 seconds. The 120-second instructions window is a simulation allocation for the difference between the 58 minutes of task time and the 60-minute section. No separate per-question deadline applies inside Q1–5.
- Deadlines are absolute timestamps. A reload or inactive tab does not restart a clock. Expired stages are advanced on resume, and missed recordings are marked interrupted.

References: https://www.ets.org/toeic/about/speaking-writing.html and https://www.iibc-global.org/english/toeic/test/sw/about/format.html (also recorded in the source manifests).

## Attempts and feedback

The existing task/submission database schema stores individual tasks, not integrated exam sessions; the current draft sets are unseeded. This implementation uses IndexedDB (qenglishit-toeic-sw, stores attempts and audio). Each attempt is keyed by UUID with slug, revision, creation time, phase and section deadlines, writing answers, recording references, interrupted tasks, and self-review notes. Audio is the actual MediaRecorder Blob, written atomically with the matching attempt snapshot. Writing and notes are autosaved. Review includes playback, word count, supplied terms, sample responses and criterion-specific practice rubrics. There is no automatic or official scaled score. No SQL migration, seeding, or account synchronization is required.

## Constraints

- The sets await independent editorial review. Scene descriptions substitute for actual photos; examiner questions use browser speech synthesis with visible text fallback. Samples are hidden in the timed UI but included in the practice client payload.
- Microphone permissions, HTTPS/localhost, a supported MediaRecorder codec and IndexedDB are required. An interrupted recording can be lost on navigation or browser termination; resuming can record the remaining portion of the current response window, which is marked interrupted. Storage failures appear with a retry action.
- Attempts and audio are private to this browser profile and origin, not an authenticated account. Clearing site storage or browser eviction may delete them. Use one tab per attempt; concurrent tabs are not coordinated. Account synchronization, remote grading, verified media and an independent content review remain future work.
