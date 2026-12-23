import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { ThemeProvider } from "@/lib/theme"
import type { PlanetariumNode, PlanetariumNodeDetail } from "@/lib/types"
import { makeClaim, makeContradiction, makeJob, makeNode } from "@/test/fixtures"

vi.mock("@/lib/api", () => ({
  listPlanetariumNodes: vi.fn(),
  refreshPlanetarium: vi.fn(),
  rebuildPlanetarium: vi.fn(),
  getJob: vi.fn(),
  getPlanetariumNodeDetail: vi.fn(),
  getConceptClaims: vi.fn(),
  listContradictions: vi.fn(),
  listSources: vi.fn().mockResolvedValue([]),
}))
// WebGL does not run in jsdom. The stand-in keeps the map's contract: it shows a choice and makes one.
vi.mock("next/dynamic", () => ({
  default: () =>
    function MapStandIn(props: {
      nodes: PlanetariumNode[]
      selectedId: string
      onSelect: (id: string) => void
    }) {
      return (
        <div data-testid="map" data-selected={props.selectedId}>
          {props.nodes.map((n) => (
            <button key={n.conceptId} onClick={() => props.onSelect(n.conceptId)}>
              planet {n.conceptName}
            </button>
          ))}
        </div>
      )
    },
}))

import {
  getConceptClaims,
  getJob,
  getPlanetariumNodeDetail,
  listContradictions,
  listPlanetariumNodes,
  rebuildPlanetarium,
  refreshPlanetarium,
} from "@/lib/api"
import PlanetariumPage from "./page"

const mockNodes = vi.mocked(listPlanetariumNodes)
const mockRefresh = vi.mocked(refreshPlanetarium)
const mockGetJob = vi.mocked(getJob)
const mockClaims = vi.mocked(getConceptClaims)

const LIGHT = makeNode("light", "Running", 1)
const HEAVY = makeNode("heavy", "Memory", 9)

const renderPage = () =>
  render(
    <ThemeProvider>
      <PlanetariumPage />
    </ThemeProvider>,
  )

beforeEach(() => {
  localStorage.clear()
  mockNodes.mockReset().mockResolvedValue([LIGHT, HEAVY])
  mockRefresh.mockReset().mockResolvedValue({ jobId: null })
  mockGetJob.mockReset()
  mockClaims.mockReset().mockResolvedValue([])
  vi.mocked(getPlanetariumNodeDetail)
    .mockReset()
    .mockResolvedValue({ description: null, isEmbedded: true } as PlanetariumNodeDetail)
  vi.mocked(listContradictions).mockReset().mockResolvedValue([])
})
afterEach(() => {
  vi.useRealTimers()
})

test("opens on the heaviest concept with its evidence kept in two sides", async () => {
  mockClaims.mockResolvedValue([
    makeClaim({ id: "a", claimText: "I kept a notebook.", assertionType: "reality" }),
    makeClaim({ id: "b", claimText: "It felt like enough.", assertionType: "perception" }),
  ])
  vi.mocked(listContradictions).mockResolvedValue([makeContradiction()])
  renderPage()

  const reality = within(await screen.findByRole("region", { name: "Reality in Memory" }))
  const perception = within(screen.getByRole("region", { name: "Perception in Memory" }))
  expect(await reality.findByText("I kept a notebook.")).toBeInTheDocument()
  expect(reality.queryByText("It felt like enough.")).not.toBeInTheDocument()
  expect(perception.getByText("It felt like enough.")).toBeInTheDocument()
  expect(screen.getByText("1 contradiction in Memory")).toBeInTheDocument()
  expect(mockClaims).toHaveBeenCalledWith("heavy")
})

test("the list and the map always show the same choice", async () => {
  renderPage()
  const list = await screen.findByLabelText("Concept")
  expect(list).toHaveValue("heavy")

  await userEvent.click(screen.getByRole("button", { name: "planet Running" }))
  expect(list).toHaveValue("light")
  expect(screen.getByRole("link", { name: "Open concept" })).toHaveAttribute("href", "/concepts/light")

  await userEvent.selectOptions(list, "heavy")
  expect(screen.getByTestId("map")).toHaveAttribute("data-selected", "heavy")
})

test("a slow answer for the last concept never shows under the next one", async () => {
  let answerHeavy: (claims: ReturnType<typeof makeClaim>[]) => void = () => {}
  mockClaims.mockImplementation((id) =>
    id === "heavy"
      ? new Promise((resolve) => {
          answerHeavy = resolve
        })
      : Promise.resolve([makeClaim({ id: "r", claimText: "I ran today.", assertionType: "reality" })]),
  )
  renderPage()
  await userEvent.selectOptions(await screen.findByLabelText("Concept"), "light")
  await screen.findByText("I ran today.")

  answerHeavy([makeClaim({ claimText: "Late answer.", assertionType: "reality" })])
  await new Promise((resolve) => setTimeout(resolve, 0))

  expect(screen.queryByText("Late answer.")).not.toBeInTheDocument()
  expect(screen.getByText("I ran today.")).toBeInTheDocument()
})

test("the last concept's evidence stays, under its own name, until the next has loaded", async () => {
  let answerLight: (claims: ReturnType<typeof makeClaim>[]) => void = () => {}
  mockClaims.mockImplementation((id) =>
    id === "light"
      ? new Promise((resolve) => {
          answerLight = resolve
        })
      : Promise.resolve([makeClaim({ claimText: "I kept a notebook.", assertionType: "reality" })]),
  )
  renderPage()
  await screen.findByText("I kept a notebook.")
  await userEvent.selectOptions(screen.getByLabelText("Concept"), "light")

  const last = screen.getByRole("region", { name: "Reality in Memory" })
  expect(within(last).getByText("I kept a notebook.")).toBeInTheDocument()
  expect(last).toHaveAttribute("aria-busy", "true")

  answerLight([makeClaim({ claimText: "I ran today.", assertionType: "reality" })])
  const next = await screen.findByRole("region", { name: "Reality in Running" })
  expect(within(next).getByText("I ran today.")).toBeInTheDocument()
  expect(screen.queryByText("I kept a notebook.")).not.toBeInTheDocument()
})

test("counts perception and interpretation apart", async () => {
  mockClaims.mockResolvedValue([
    makeClaim({ id: "a", assertionType: "perception" }),
    makeClaim({ id: "b", assertionType: "interpretation" }),
  ])
  renderPage()
  expect(await screen.findByRole("button", { name: "Interpretation 1" })).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Perception 1" })).toBeInTheDocument()
})

test("marks concepts added since the last visit until they are opened", async () => {
  localStorage.setItem("locigraph-seen-concepts", JSON.stringify(["heavy"]))
  renderPage()
  const added = await screen.findByRole("option", { name: "Running (new)" })

  await userEvent.selectOptions(screen.getByLabelText("Concept"), "light")
  expect(added).toHaveTextContent(/^Running$/)
})

test("shows an error for the evidence without losing the map", async () => {
  mockClaims.mockRejectedValue(new Error("claims down"))
  renderPage()
  expect(await screen.findByRole("alert")).toHaveTextContent("claims down")
  expect(screen.getByTestId("map")).toBeInTheDocument()
})

test("an empty map says what to do next", async () => {
  mockNodes.mockResolvedValue([])
  renderPage()
  expect(await screen.findByText(/your map is empty/i)).toBeInTheDocument()
  expect(screen.getByRole("link", { name: "Import a source" })).toHaveAttribute("href", "/import")
  expect(screen.getByRole("link", { name: "Review concepts" })).toHaveAttribute("href", "/review")
})

test("shows an error when the map fails to load", async () => {
  mockNodes.mockRejectedValue(new Error("boom"))
  renderPage()
  expect(await screen.findByRole("alert")).toHaveTextContent("boom")
})

test("shows the stored map when the refresh check fails", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  mockRefresh.mockRejectedValue(new Error("refresh down"))
  renderPage()
  expect(await screen.findByTestId("map")).toBeInTheDocument()
  expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  warn.mockRestore()
})

test("rebuilds on request and reports a failure", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.mocked(rebuildPlanetarium).mockResolvedValue({ jobId: "job-1" } as Awaited<ReturnType<typeof rebuildPlanetarium>>)
  mockGetJob.mockResolvedValue(makeJob({ status: "failed", error: "projection broke" }))
  renderPage()

  await userEvent.click(await screen.findByRole("button", { name: "Rebuild map" }), { delay: null })
  expect(screen.getByRole("button", { name: "Rebuilding map…" })).toBeDisabled()
  await vi.advanceTimersByTimeAsync(1200)

  expect(await screen.findByRole("alert")).toHaveTextContent("projection broke")
  expect(screen.getByRole("button", { name: "Rebuild map" })).toBeEnabled()
})

test("says the first map is being built", async () => {
  mockRefresh.mockResolvedValue({ jobId: "job-1" })
  mockNodes.mockResolvedValue([])
  mockGetJob.mockResolvedValue(makeJob())
  renderPage()
  expect(await screen.findByText(/map is being built/i)).toBeInTheDocument()
  expect(screen.getByRole("button", { name: "Updating map…" })).toBeDisabled()
})

test("loads the map again when the update completes", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  mockRefresh.mockResolvedValue({ jobId: "job-1" })
  mockNodes.mockResolvedValueOnce([HEAVY]).mockResolvedValueOnce([HEAVY, LIGHT])
  mockGetJob.mockResolvedValue(makeJob({ status: "completed" }))
  renderPage()
  await vi.advanceTimersByTimeAsync(1200)
  expect(await screen.findByRole("button", { name: "planet Running" })).toBeInTheDocument()
})

test.each([
  ["fails", () => mockGetJob.mockResolvedValue(makeJob({ status: "failed", error: "it broke" }))],
  ["cannot be followed", () => mockGetJob.mockRejectedValue(new Error("it broke"))],
])("keeps the old map when the update %s", async (_name, arrange) => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  mockRefresh.mockResolvedValue({ jobId: "job-1" })
  arrange()
  renderPage()
  await vi.advanceTimersByTimeAsync(1200)
  expect(await screen.findByRole("alert")).toHaveTextContent("it broke")
  expect(screen.getByTestId("map")).toBeInTheDocument()
})

test("stops asking after leaving the page", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  mockRefresh.mockResolvedValue({ jobId: "job-1" })
  mockGetJob.mockResolvedValue(makeJob())
  const { unmount } = renderPage()
  await vi.advanceTimersByTimeAsync(2400)
  unmount()
  const calls = mockGetJob.mock.calls.length
  await vi.advanceTimersByTimeAsync(6000)
  expect(calls).toBeGreaterThan(0)
  expect(mockGetJob).toHaveBeenCalledTimes(calls)
})
