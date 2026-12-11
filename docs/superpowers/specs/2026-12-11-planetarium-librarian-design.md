# Planetarium Librarian Design (Phase 4 Plan 4)

## Purpose

Rebuild the Planetarium automatically when its data has changed, so the user
no longer has to press Rebuild. See
[the Phase 4 roadmap](2026-07-10-phase4-planetarium-roadmap.md).

## Decisions

| Question | Decision |
|---|---|
| When to check | When the user opens `/planetarium`. No scheduler, no write-path hooks. |
| How much change | One new item is enough. No setting. |
| Age alone | Never triggers a rebuild, even though brightness drifts with age. |
| While rebuilding | Show the current view, say it is updating, reload when done. |
| After a failure | Opening the page starts nothing new until something changes. The worker's existing retries and healing still run. The button still works. |

## Staleness rule

A projection is stale when:

    newest change  >  latest started_at of any project_planetarium job

"Newest change" is the largest `created_at` across `concepts`,
`claim_concept_edges`, `contradictions`, `revisions`, `importance_signals`
(`target_type = 'concept'`) and `semantic_vectors` joined to
`claim_concept_edges`. All RLS-scoped.

- No concepts: not stale.
- Concepts but no started job: stale.
- Comparing with `started_at`, not `completed_at`, means changes made during a
  rebuild count as new.
- A failed job has a `started_at`, so the same comparison covers "wait for a
  new change after a failure". No separate failure rule.
- Manual rebuilds use the same job type, so they reset the baseline too.

Embeddings are in the list because they set a planet's position: without them,
a concept embedded after a rebuild would stay on the fallback shell.

## API

New endpoint in `backend/app/api/planetarium.py`:

`POST /planetarium/refresh` returns `{"job_id": "<id>" | null}`.

In one transaction:

1. Take a per-user `pg_advisory_xact_lock`, so two simultaneous page loads
   cannot both create a job.
2. If a `project_planetarium` job is pending or running, return its id.
3. Else, if stale, create a job and return its id.
4. Else return `null`.

Send the dramatiq message after the transaction commits, only for a newly
created job, as `POST /planetarium/rebuild` does.

If the message cannot be sent, the new job is marked failed (never started) and
the call returns 503, so the next visit tries again.

A separate POST keeps `GET /planetarium/nodes` free of side effects and its
response shape unchanged. `POST /planetarium/rebuild` keeps its request and
response, and now handles a failed send the same way.

### Dead jobs

Step 2 first marks dead jobs failed, like
`JobRepository.find_active_job_for_source`, with two differences:

- The threshold is the actor's time limit (30 minutes), because a rebuild
  sends no heartbeats after it starts.
- A reclaimed `running` job gets `started_at = NULL`, so a worker crash does
  not count as "this data was already tried".

## Code placement

- `kernel/planetarium.py`: `is_projection_stale(conn) -> bool`.
- `kernel/db/jobs.py`: find-or-reclaim the active job by `job_type`.

No migration, no new dependency.

## Frontend

- On mount, `/planetarium` loads nodes as now and also calls
  `/planetarium/refresh`.
- If a job id comes back, poll it with the existing job-status call and reload
  the nodes when it completes.
- While polling, the Rebuild button is disabled and reads "Updating…". With no
  nodes yet, the empty message reads "Building…".
- On failure, keep the old view and show the existing rebuild error.
- A failed refresh call must not block showing the nodes.
- Move the polling loop out of `RebuildButton` so both paths share it, and
  stop it when the page unmounts.

## Tests

Kernel (staleness): no concepts; never built; nothing new; each of the six
sources newer than the last start; change during a rebuild; failed job with
and without a later change.

API: returns `null` when fresh; creates and enqueues once when stale; reuses an
active job; concurrent calls create one job; reclaims a dead job; another
user's changes and jobs are invisible.

Frontend (Vitest, as the page's existing tests are): opening a stale Planetarium
shows the updating state and then the planets. CI runs only the Python tests
today, so the work adds a frontend CI job.

## Known limits

- Deletions (for example a purged source) add no rows, so they do not trigger a
  rebuild. The button covers it.
- A job queued for more than 30 minutes behind other work is treated as lost,
  and each visit after that can queue another duplicate.
- A dead job is reclaimed only on the next page load, so an open tab keeps
  showing "Updating…" until then.
- A new rebuild can overlap a failed one's pending retry (or a manual press);
  one may fail on the unique node constraint and retry.
- A write whose transaction began before a rebuild started but committed after
  it read is not counted until something else changes.

## Out of scope

Scheduled or background rebuilds, a threshold setting, age-based refresh, and
every other Librarian role.
