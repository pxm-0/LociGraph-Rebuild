import type { PlanetariumNode } from "./types"

// A made-up archive for the public landing page. Real archive data stays private.
// Placed by hand so that no planet or label covers another when the map opens.
const PLACES: [name: string, x: number, y: number, z: number, radius: number, brightness: number][] = [
  ["Memory", 0, 0, 0, 2.2, 1],
  ["Attention", 3.6, -4.6, 0.8, 1.5, 0.9],
  ["Time", 4.4, 3.8, -0.8, 1.3, 0.6],
  ["Identity", -4.4, -2.2, 0.6, 1.2, 0.7],
  ["Language", -4.2, 3.6, -0.6, 1.1, 0.5],
  ["Place", 0.4, 6.6, 0.4, 0.9, 0.4],
  ["Habit", -2.6, -6.2, -0.4, 0.8, 0.8],
  ["Sleep", 5.6, -0.6, 0.2, 0.7, 0.3],
]

export const DEMO_NODES: PlanetariumNode[] = PLACES.map(([name, x, y, z, radius, brightness], i) => ({
  id: `demo-${i}`,
  conceptId: `demo-concept-${i}`,
  conceptName: name,
  conceptType: "concept",
  x,
  y,
  z,
  theta: 0,
  phi: 0,
  radius,
  mass: radius,
  brightness,
  color: "#4fa3e3",
  visualClass: "planet",
  projectionVersion: "demo",
  projectionAlgorithm: "by-hand",
  createdAt: null,
}))
