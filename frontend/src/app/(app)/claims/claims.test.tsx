import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { makeClaim } from "@/test/fixtures"
import ClaimsPage from "./page"

vi.mock("@/lib/api", () => ({
  listClaims: vi.fn(),
  getClaimsCount: vi.fn(),
  listSources: vi.fn().mockResolvedValue([]),
}))

import { getClaimsCount, listClaims } from "@/lib/api"
const mockList = vi.mocked(listClaims)
const mockCount = vi.mocked(getClaimsCount)

const makeClaims = (count: number, offset = 0) =>
  Array.from({ length: count }, (_, i) =>
    makeClaim({ id: `c${offset + i}`, claimText: `claim ${offset + i}` }),
  )

describe("ClaimsPage", () => {
  beforeEach(() => {
    mockList.mockReset()
    mockCount.mockReset().mockResolvedValue(0)
  })

  it("links each claim to its own page and its source", async () => {
    mockList.mockResolvedValueOnce(makeClaims(1))
    render(<ClaimsPage />)

    expect(await screen.findByRole("link", { name: "claim 0" })).toHaveAttribute("href", "/claims/c0")
    expect(screen.getByRole("link", { name: "Source" })).toHaveAttribute("href", "/observations?source=src-1")
  })

  it("asks the server for the chosen facet and type, not only the loaded rows", async () => {
    mockList.mockResolvedValue(makeClaims(1))
    render(<ClaimsPage />)
    await screen.findByText("claim 0")

    await userEvent.click(screen.getByRole("button", { name: "Perception" }))
    await userEvent.selectOptions(screen.getByLabelText("Type"), "decision")

    await waitFor(() =>
      expect(mockList).toHaveBeenLastCalledWith({
        assertionType: "perception",
        claimType: "decision",
        limit: 100,
        offset: 0,
      }),
    )
    expect(mockCount).toHaveBeenLastCalledWith({ assertionType: "perception", claimType: "decision" })
  })

  it("appends the next page and then stops offering more", async () => {
    mockList.mockResolvedValueOnce(makeClaims(100)).mockResolvedValueOnce(makeClaims(10, 100))
    mockCount.mockResolvedValue(110)
    render(<ClaimsPage />)
    expect(await screen.findByText("100 of 110")).toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "Load more" }))

    expect(await screen.findByText("claim 109")).toBeInTheDocument()
    expect(screen.getByText("claim 0")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Load more" })).not.toBeInTheDocument()
  })

  it("keeps the loaded claims when the next page fails", async () => {
    mockList.mockResolvedValueOnce(makeClaims(100)).mockRejectedValueOnce(new Error("network error"))
    mockCount.mockResolvedValue(150)
    render(<ClaimsPage />)

    await userEvent.click(await screen.findByRole("button", { name: "Load more" }))

    expect(await screen.findByRole("alert")).toHaveTextContent("network error")
    expect(screen.getByText("claim 0")).toBeInTheDocument()
  })

  it("says when the text filter covers only part of the archive", async () => {
    mockList.mockResolvedValueOnce(makeClaims(100))
    mockCount.mockResolvedValue(150)
    render(<ClaimsPage />)
    await screen.findByText("claim 0")

    await userEvent.type(screen.getByLabelText("Filter the claims shown"), "zebra")

    expect(screen.getByText(/None of the claims loaded so far/)).toBeInTheDocument()
  })
})
