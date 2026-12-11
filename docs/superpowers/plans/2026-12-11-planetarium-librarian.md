# Planetarium Librarian Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Opening `/planetarium` rebuilds the projection by itself when its data has changed.

**Architecture:** A kernel function compares the newest data change with the last started rebuild. A new `POST /planetarium/refresh` runs that check under a per-user lock and enqueues the existing `project_planetarium` job. The page calls it on open and polls the job.

**Tech Stack:** FastAPI, SQLAlchemy async + PostgreSQL RLS, Dramatiq, Next.js, Vitest. No new dependency, no migration.

**Spec:** `docs/superpowers/specs/2026-12-11-planetarium-librarian-design.md`

## Global Constraints

- One new item is enough to be stale. No setting, no scheduler, no age-based refresh.
- Dead-job threshold: `PROJECT_PLANETARIUM_TIME_LIMIT_MS / 1000` (30 minutes).
- `POST /planetarium/rebuild` and `GET /planetarium/nodes` do not change.
- All queries run through `kernel.db.session.session(user_id)`.
- Do not run tests on the Mac host. This repo has no `argus-dev.json`, so tests run in the PR's CI: push, then read the run.
- API tests that use `seeded_user` create only concepts: its teardown does not delete `revisions`.

## Review Focus

- The queue is down when refresh enqueues: the job must not stay `pending` and block the next visit (Task 2).
- The page is reopened while a failed job waits for its retry: no second job (Task 1).
- React mounts the page twice, or two tabs open: one job (Task 2).
- The user leaves the page mid-rebuild: polling stops (Task 3).
- A status poll fails: the old planets stay and an error shows (Task 3).

---

### Task 1: Staleness rule

**Files:**
- Modify: `kernel/planetarium.py`
- Test: `tests/kernel/test_planetarium_staleness.py` (create)

**Interfaces:**
- Produces: `async def is_projection_stale(conn: AsyncConnection) -> bool` in `kernel.planetarium`

- [ ] **Step 1: Write the failing tests**

Use `make_user`, and `_seed_concept` imported from `tests/kernel/test_planetarium.py`. "Start a rebuild" means `JobRepository.create(user_id, "project_planetarium")` then `mark_running`, in its own `session()` block, so later rows get a later `now()`.

| Test | Arrange | Assert |
|---|---|---|
| `test_not_stale_without_concepts` | new user | `False` |
| `test_stale_when_never_built` | seed one concept | `True` |
| `test_not_stale_when_nothing_changed` | seed, start | `False` |
| `test_stale_after_new_item` (parametrized: `concept`, `edge`, `contradiction`, `revision`, `pin`, `embedding`) | seed, start, add that one item | `True` |
| `test_pin_on_other_target_type_is_ignored` | seed, start, pin with `target_type="claim"` | `False` |
| `test_change_during_rebuild_counts` | seed, start, add concept, `mark_completed` | `True` |
| `test_failed_job_blocks_retry_until_change` | seed, start, `record_attempt(job.id, "boom")` | `False`; after adding a concept, `True` |
| `test_unstarted_job_is_not_a_baseline` | seed, create job only | `True` |

- [ ] **Step 2: Push and confirm CI fails** on `ImportError: cannot import name 'is_projection_stale'`.

- [ ] **Step 3: Implement `is_projection_stale`**

One SQL statement; `GREATEST` ignores NULLs.

```sql
WITH newest AS (
    SELECT GREATEST(
        (SELECT max(created_at) FROM concepts),
        (SELECT max(created_at) FROM claim_concept_edges),
        (SELECT max(created_at) FROM contradictions),
        (SELECT max(created_at) FROM revisions),
        (SELECT max(created_at) FROM importance_signals WHERE target_type = 'concept'),
        (SELECT max(sv.created_at) FROM semantic_vectors sv
           JOIN claim_concept_edges cce ON cce.claim_id = sv.claim_id)
    ) AS changed_at
), built AS (
    SELECT max(started_at) AS started_at FROM jobs WHERE job_type = 'project_planetarium'
)
SELECT EXISTS (SELECT 1 FROM concepts)
   AND (built.started_at IS NULL OR newest.changed_at > built.started_at)
FROM newest, built
```

- [ ] **Step 4: Push and confirm CI passes.**
- [ ] **Step 5: Commit** `feat: detect a stale planetarium projection`

---

### Task 2: Refresh endpoint

**Files:**
- Modify: `kernel/db/jobs.py`, `backend/app/api/planetarium.py`
- Test: `tests/kernel/test_jobs_repository.py`, `tests/backend/test_planetarium_api.py`

**Interfaces:**
- Consumes: `is_projection_stale(conn)`
- Produces: `async def find_active_job(self, job_type: str, *, stale_after_seconds: int) -> UUID | None` on `JobRepository`
- Produces: `POST /planetarium/refresh` (status 200) returning `{"job_id": str | None}`

- [ ] **Step 1: Write the failing repository tests** (age rows with `UPDATE jobs SET ... = now() - interval '31 minutes'`; threshold `1800`)

  - `test_find_active_job_returns_pending_and_running`
  - `test_find_active_job_ignores_completed_failed_and_other_types`: returns `None`
  - `test_find_active_job_reclaims_dead_running_job`: returns `None`; the row is `failed` with `started_at IS NULL`
  - `test_find_active_job_reclaims_lost_pending_job`: returns `None`; the row is `failed`

- [ ] **Step 2: Write the failing API tests** (the autouse `_no_broker` fixture records sends)

  - `test_refresh_requires_auth`: 401
  - `test_refresh_returns_null_without_concepts`: `{"job_id": None}`, no send
  - `test_refresh_enqueues_once_when_stale`: seed a concept; two calls return the same id, one send
  - `test_refresh_returns_null_after_rebuild`: seed, create + `mark_running` + `mark_completed`; `None`
  - `test_concurrent_refresh_creates_one_job`: `asyncio.gather` of two calls; same id, one send
  - `test_refresh_ignores_other_tenants`: `make_user` has a concept and a pending job; seeded user gets `None`
  - `test_refresh_marks_job_failed_when_enqueue_fails`: make `send` raise `ConnectionError`; response is 503, the job is `failed` with `started_at IS NULL`; with `send` restored, the next call creates a new job

- [ ] **Step 3: Push and confirm CI fails** on the missing method and a 404 route.

- [ ] **Step 4: Implement `find_active_job`**, following `find_active_job_for_source`. Its reclaim of a `running` row also sets `started_at = NULL`.

- [ ] **Step 5: Implement the endpoint.** Inside one `session()`:

```python
await conn.execute(
    text("SELECT pg_advisory_xact_lock(hashtextextended(:key, 0))"),
    {"key": f"planetarium-refresh:{user_id}"},
)
```

then return the active job, else create one if stale, else `None`. After the block, `send` only a newly created job. If `send` raises: log it, `record_attempt` on the job with `"could not queue the rebuild"`, and raise `HTTPException(503)` with the same message.

- [ ] **Step 6: Push and confirm CI passes.**
- [ ] **Step 7: Commit** `feat: add planetarium refresh endpoint`

---

### Task 3: Refresh on page open

**Files:**
- Create: `frontend/src/lib/watchJob.ts`
- Modify: `frontend/src/lib/api.ts`, `frontend/src/app/(app)/planetarium/page.tsx`, `frontend/src/components/planetarium/RebuildButton.tsx`, `.github/workflows/ci.yml`, `README.md`
- Test: `frontend/src/app/(app)/planetarium/planetarium.test.tsx`, `frontend/src/components/planetarium/RebuildButton.test.tsx`

**Interfaces:**
- Consumes: `POST /planetarium/refresh`
- Produces: `refreshPlanetarium(): Promise<{ jobId: string | null }>` in `api.ts`
- Produces: `watchJob(jobId: string, signal: AbortSignal): Promise<Job | null>` (polls every 1200 ms; `null` once aborted)
- Produces: optional `isUpdating?: boolean` prop on `RebuildButton`

- [ ] **Step 1: Add a `frontend` job to CI** so these tests run somewhere. Pin actions by commit SHA like the `checks` job; Node version from `frontend/Dockerfile`; in `frontend/`: `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`. Push and confirm it passes before changing any frontend code.

- [ ] **Step 2: Write the failing tests** (mock `refreshPlanetarium` and `getJob`; default `{ jobId: null }`)

  - `shows Building while the first projection is made`: no nodes, job `running`; text `/building/i`
  - `reloads the nodes when the refresh job completes`: `listPlanetariumNodes` called twice, scene shows the new count
  - `passes isUpdating to the rebuild button while the job runs`
  - `keeps the old planets and shows an error when the job fails`: scene stays, alert shows `job.error`
  - `keeps the old planets when a status poll throws`
  - `shows nodes when the refresh call itself fails`: scene renders, no alert
  - `stops polling after unmount`: `getJob` call count does not grow
  - In `RebuildButton.test.tsx`, `is disabled and reads Updating while isUpdating`

- [ ] **Step 3: Push and confirm the `frontend` job fails.**

- [ ] **Step 4: Implement.** Move the polling loop from `RebuildButton` into `watchJob`; both callers abort on unmount. The page calls `refreshPlanetarium` in its own effect, separate from `load`.

- [ ] **Step 5: Update the README** Planetarium sections with one paragraph on the automatic refresh.

- [ ] **Step 6: Push and confirm both CI jobs pass.**
- [ ] **Step 7: Commit** `feat: refresh the planetarium when it is opened`
