import { expect, test } from "vitest"
import { placeLabels } from "./labels"

const box = (left: number, top: number) => ({ left, top, right: left + 10, bottom: top + 10 })

test("hides a later label that meets an earlier one, and lets the next one use the room", () => {
  expect(placeLabels([[box(0, 0)], [box(5, 5)], [box(12, 12)]], [])).toEqual([
    box(0, 0),
    null,
    box(12, 12),
  ])
})

test("moves a label to its next place when an obstacle is in the way", () => {
  expect(placeLabels([[box(0, 0), box(0, 40)], [box(20, 0)]], [box(5, 5)])).toEqual([
    box(0, 40),
    box(20, 0),
  ])
})

test("keeps the first label even when nowhere is free", () => {
  expect(placeLabels([[box(0, 0)], [box(20, 0)]], [box(0, 0), box(25, 5)])).toEqual([box(0, 0), null])
})
