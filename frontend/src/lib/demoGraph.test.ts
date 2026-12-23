import { expect, test } from "vitest"
import { DEMO_NODES } from "./demoGraph"

test("no planet covers another when the map opens", () => {
  const touching = DEMO_NODES.flatMap((a, i) =>
    DEMO_NODES.slice(i + 1)
      .filter((b) => Math.hypot(a.x - b.x, a.y - b.y) <= a.radius + b.radius)
      .map((b) => `${a.conceptName} and ${b.conceptName}`),
  )
  expect(touching).toEqual([])
})
