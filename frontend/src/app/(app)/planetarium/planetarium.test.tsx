import { render, screen } from "@testing-library/react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"
import type { Job, PlanetariumNode } from "@/lib/types"

vi.mock("@/lib/api", () => ({
  listPlanetariumNodes: vi.fn(),
  refreshPlanetarium: vi.fn(),
  getJob: vi.fn(),
}))
vi.mock("@/components/planetarium/PlanetariumScene", () => ({
  PlanetariumScene: ({ nodes }: { nodes: PlanetariumNode[] }) => (
    <div data-testid="scene">{nodes.length} nodes</div>
  ),
}))
vi.mock("@/components/planetarium/RebuildButton", () => ({
  RebuildButton: ({ isUpdating }: { isUpdating?: boolean }) => (
    <button disabled={isUpdating}>Rebuild Planetarium</button>
  ),
}))

import { getJob, listPlanetariumNodes, refreshPlanetarium } from "@/lib/api"
import PlanetariumPage from "./page"

const mockListPlanetariumNodes = vi.mocked(listPlanetariumNodes)
const mockRefresh = vi.mocked(refreshPlanetarium)
const mockGetJob = vi.mocked(getJob)

const node = (id: string) => ({ id }) as PlanetariumNode
const job = (status: string, error: string | null = null) => ({ status, error }) as Job

function startRefreshJob() {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  mockRefresh.mockResolvedValue({ jobId: "job-1" })
}

beforeEach(() => {
  vi.resetAllMocks()
  mockRefresh.mockResolvedValue({ jobId: null })
})
afterEach(() => {
  vi.useRealTimers()
})

test("shows Building and disables the button while the first projection is made", async () => {
  startRefreshJob()
  mockListPlanetariumNodes.mockResolvedValue([])
  mockGetJob.mockResolvedValue(job("running"))

  render(<PlanetariumPage />)

  expect(await screen.findByText(/building/i)).toBeInTheDocument()
  expect(screen.getByRole("button", { name: /rebuild planetarium/i })).toBeDisabled()
})

test("reloads the nodes when the refresh job completes", async () => {
  startRefreshJob()
  mockListPlanetariumNodes
    .mockResolvedValueOnce([node("n1")])
    .mockResolvedValueOnce([node("n1"), node("n2")])
  mockGetJob.mockResolvedValue(job("completed"))

  render(<PlanetariumPage />)
  await vi.advanceTimersByTimeAsync(1200)

  await vi.waitFor(() => expect(screen.getByTestId("scene")).toHaveTextContent("2 nodes"))
})

test("keeps the old planets and shows an error when the job fails", async () => {
  startRefreshJob()
  mockListPlanetariumNodes.mockResolvedValue([node("n1")])
  mockGetJob.mockResolvedValue(job("failed", "projection broke"))

  render(<PlanetariumPage />)
  await vi.advanceTimersByTimeAsync(1200)

  expect(await screen.findByRole("alert")).toHaveTextContent("projection broke")
  expect(screen.getByTestId("scene")).toHaveTextContent("1 nodes")
})

test("keeps the old planets when a status poll throws", async () => {
  startRefreshJob()
  mockListPlanetariumNodes.mockResolvedValue([node("n1")])
  mockGetJob.mockRejectedValue(new Error("poll failed"))

  render(<PlanetariumPage />)
  await vi.advanceTimersByTimeAsync(1200)

  expect(await screen.findByRole("alert")).toHaveTextContent("poll failed")
  expect(screen.getByTestId("scene")).toHaveTextContent("1 nodes")
})

test("shows nodes without an error when the refresh call itself fails", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  mockRefresh.mockRejectedValue(new Error("refresh down"))
  mockListPlanetariumNodes.mockResolvedValue([node("n1")])

  render(<PlanetariumPage />)

  expect(await screen.findByTestId("scene")).toHaveTextContent("1 nodes")
  expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  warn.mockRestore()
})

test("stops polling after unmount", async () => {
  startRefreshJob()
  mockListPlanetariumNodes.mockResolvedValue([])
  mockGetJob.mockResolvedValue(job("running"))

  const { unmount } = render(<PlanetariumPage />)
  await vi.advanceTimersByTimeAsync(2400)
  unmount()
  const calls = mockGetJob.mock.calls.length
  await vi.advanceTimersByTimeAsync(6000)

  expect(calls).toBeGreaterThan(0)
  expect(mockGetJob).toHaveBeenCalledTimes(calls)
})

test("shows an empty-state message when there are no nodes yet", async () => {
  mockListPlanetariumNodes.mockResolvedValue([])
  render(<PlanetariumPage />)
  expect(await screen.findByText(/nothing to show yet/i)).toBeInTheDocument()
})

test("renders the scene once nodes load", async () => {
  mockListPlanetariumNodes.mockResolvedValue([{ id: "n1" } as PlanetariumNode])
  render(<PlanetariumPage />)
  expect(await screen.findByTestId("scene")).toHaveTextContent("1 nodes")
})

test("shows an error message on fetch failure", async () => {
  mockListPlanetariumNodes.mockRejectedValue(new Error("boom"))
  render(<PlanetariumPage />)
  expect(await screen.findByRole("alert")).toHaveTextContent("boom")
})

test("always renders the rebuild button", async () => {
  mockListPlanetariumNodes.mockResolvedValue([])
  render(<PlanetariumPage />)
  expect(await screen.findByRole("button", { name: /rebuild planetarium/i })).toBeInTheDocument()
})
