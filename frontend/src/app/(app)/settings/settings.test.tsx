import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/lib/api", async (importOriginal) => ({
  ApiError: (await importOriginal<typeof import("@/lib/api")>()).ApiError,
  getModelSettings: vi.fn(),
  setJobModel: vi.fn(),
}))

import { ApiError, getModelSettings, setJobModel } from "@/lib/api"
import SettingsPage from "./page"

describe("SettingsPage", () => {
  beforeEach(() => {
    vi.mocked(setJobModel).mockReset()
    vi.mocked(getModelSettings)
      .mockReset()
      .mockResolvedValue({
        options: [{ id: "gpt-6-luna", name: "GPT-6 Luna", description: "Lowest cost." }],
        jobs: [
          { job: "extraction", defaultModel: "server-model", model: null },
          { job: "custodian", defaultModel: "server-model", model: "gpt-6-luna" },
        ],
      })
  })

  it("saves a choice, and can return to the server default", async () => {
    vi.mocked(setJobModel).mockImplementation(async (job, model) => ({
      job,
      defaultModel: "server-model",
      model,
    }))
    render(<SettingsPage />)
    const claims = await screen.findByLabelText("Finding claims")
    expect(claims).toHaveDisplayValue("Server default (server-model)")
    expect(screen.getByLabelText("Custodian")).toHaveDisplayValue("GPT-6 Luna")

    await userEvent.selectOptions(claims, "GPT-6 Luna")
    expect(setJobModel).toHaveBeenLastCalledWith("extraction", "gpt-6-luna")
    expect(await screen.findByText("Saved")).toBeInTheDocument()

    await userEvent.selectOptions(claims, "Server default (server-model)")
    expect(setJobModel).toHaveBeenLastCalledWith("extraction", null)
  })

  it("goes back to the saved choice when saving fails", async () => {
    vi.mocked(setJobModel).mockRejectedValue(new Error("offline"))
    render(<SettingsPage />)
    const claims = await screen.findByLabelText("Finding claims")
    await userEvent.selectOptions(claims, "GPT-6 Luna")
    expect(await screen.findByText(/Not saved/)).toBeInTheDocument()
    expect(claims).toHaveDisplayValue("Server default (server-model)")

    vi.mocked(setJobModel).mockRejectedValue(new ApiError(401, "not authenticated"))
    await userEvent.selectOptions(claims, "GPT-6 Luna")
    expect(await screen.findByText(/sign in again/)).toBeInTheDocument()
  })

  it("says so when the settings do not load", async () => {
    vi.mocked(getModelSettings).mockRejectedValue(new Error("Server unavailable."))
    render(<SettingsPage />)
    expect(await screen.findByRole("alert")).toHaveTextContent("Server unavailable.")
  })
})
