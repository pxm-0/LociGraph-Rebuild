import { beforeEach, expect, test } from "vitest"
import { findNewConcepts, markConceptSeen } from "./seen"

beforeEach(() => localStorage.clear())

test("marks only concepts added to an archive already seen", () => {
  expect(findNewConcepts([]).size).toBe(0)
  expect(findNewConcepts(["a", "b"]).size).toBe(0)
  expect([...findNewConcepts(["a", "b", "c"])]).toEqual(["c"])
  markConceptSeen("c")
  expect(findNewConcepts(["a", "b", "c"]).size).toBe(0)
})
