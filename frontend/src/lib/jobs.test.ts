import { expect, test } from "vitest"
import { makeJob } from "@/test/fixtures"
import { unresolvedFailures } from "./attention"
import { groupJobs, summarizeJobs } from "./jobs"

test("groups jobs with the latest work first and keeps work without a source", () => {
  const jobs = [
    makeJob({ id: "a1", sourceId: "a", createdAt: "2024-01-01" }),
    makeJob({ id: "map", sourceId: null, createdAt: "2024-01-03" }),
    makeJob({ id: "a2", sourceId: "a", createdAt: "2024-01-02" }),
  ]
  expect(groupJobs(jobs).map((g) => [g.sourceId, g.jobs.map((j) => j.id)])).toEqual([
    [null, ["map"]],
    ["a", ["a2", "a1"]],
  ])
})

test("summarises in a fixed order and leaves out what is absent", () => {
  expect(summarizeJobs([makeJob({ status: "completed" }), makeJob({ status: "pending" })])).toBe(
    "1 waiting, 1 completed",
  )
})

test("a failure stays unresolved until the same work on the same source runs again", () => {
  const failed = makeJob({ id: "f", status: "failed", createdAt: "2024-01-02" })
  const later = { status: "completed", createdAt: "2024-01-03" }
  expect(unresolvedFailures([failed, makeJob({ id: "x", ...later, sourceId: "other" })])).toEqual([failed])
  expect(unresolvedFailures([failed, makeJob({ id: "x", ...later, jobType: "embed_claims" })])).toEqual([failed])
  expect(unresolvedFailures([failed, makeJob({ id: "x", ...later, createdAt: "2024-01-01" })])).toEqual([failed])
  expect(unresolvedFailures([failed, makeJob({ id: "x", ...later })])).toEqual([])
})
