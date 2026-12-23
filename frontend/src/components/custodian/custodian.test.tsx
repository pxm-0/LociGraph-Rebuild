import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { CustodianLoggedItem } from "@/lib/types"
import { CustodianPanel } from "./CustodianPanel"

vi.mock("@/lib/api", () => ({
  createCustodianSession: vi.fn(),
  listCustodianSessions: vi.fn(),
  getCustodianMessages: vi.fn(),
  endCustodianSession: vi.fn(),
  streamCustodianMessage: vi.fn(),
  listLoggedItems: vi.fn(),
  acceptLoggedItem: vi.fn(),
  rejectLoggedItem: vi.fn(),
}))

import {
  acceptLoggedItem,
  createCustodianSession,
  getCustodianMessages,
  listCustodianSessions,
  listLoggedItems,
  streamCustodianMessage,
} from "@/lib/api"
const mockCreate = vi.mocked(createCustodianSession)
const mockStream = vi.mocked(streamCustodianMessage)
const mockItems = vi.mocked(listLoggedItems)

const SESSION = {
  id: "s1",
  title: null,
  startedAt: "2024-05-12T14:32:01Z",
  endedAt: null,
  model: "gpt-4o-mini",
  provider: "openai",
}

const makeProposal = (overrides: Partial<CustodianLoggedItem> = {}): CustodianLoggedItem => ({
  id: "p1",
  sessionId: "s1",
  itemType: "note",
  targetId: null,
  content: { content: "Remember this." },
  status: "proposed",
  createdAt: "2024-05-12T14:32:01Z",
  resolvedAt: null,
  ...overrides,
})

async function ask(text: string) {
  await userEvent.type(screen.getByLabelText("Message to the Custodian"), `${text}{Enter}`)
}

describe("CustodianPanel", () => {
  beforeEach(() => {
    mockCreate.mockReset().mockResolvedValue(SESSION)
    mockStream.mockReset().mockImplementation(async (_id, _content, handlers) => handlers.onDone())
    mockItems.mockReset().mockResolvedValue([])
    vi.mocked(listCustodianSessions).mockReset().mockResolvedValue([])
    vi.mocked(getCustodianMessages).mockReset().mockResolvedValue([])
    vi.mocked(acceptLoggedItem).mockReset()
  })

  it("starts a conversation on the first message and shows the reply as it arrives", async () => {
    mockStream.mockImplementationOnce(async (_id, _content, handlers) => {
      handlers.onToken("Hel")
      handlers.onToken("lo")
      handlers.onDone()
    })
    render(<CustodianPanel onClose={() => {}} />)
    await ask("Hi")

    expect(await screen.findByText("Hello")).toBeInTheDocument()
    expect(mockCreate).toHaveBeenCalledTimes(1)
    expect(mockStream).toHaveBeenCalledWith("s1", "Hi", expect.anything())
  })

  it("shows a proposal and what became of it", async () => {
    mockItems.mockResolvedValue([makeProposal()])
    vi.mocked(acceptLoggedItem).mockResolvedValueOnce(makeProposal({ status: "accepted" }))
    render(<CustodianPanel onClose={() => {}} />)
    await ask("log it")

    await userEvent.click(await screen.findByRole("button", { name: "Accept" }))
    expect(await screen.findByText(/^Accepted: Save as note/)).toBeInTheDocument()
  })

  it("keeps a proposal open when accepting it fails", async () => {
    mockItems.mockResolvedValue([makeProposal()])
    vi.mocked(acceptLoggedItem).mockRejectedValueOnce(new Error("not saved"))
    render(<CustodianPanel onClose={() => {}} />)
    await ask("log it")

    await userEvent.click(await screen.findByRole("button", { name: "Accept" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("not saved")
    expect(screen.getByRole("button", { name: "Accept" })).toBeEnabled()
  })

  it("says a proposing step is a proposal, not a search", async () => {
    mockStream.mockImplementationOnce(async (_id, _content, handlers) => {
      handlers.onToolCall("propose_note", "")
      handlers.onDone()
    })
    render(<CustodianPanel onClose={() => {}} />)
    await ask("log it")

    expect(await screen.findByText("Proposed a change to your archive")).toBeInTheDocument()
    expect(screen.queryByText(/Searched the archive/)).not.toBeInTheDocument()
  })

  it("puts a contradiction decision in words", async () => {
    mockItems.mockResolvedValue([
      makeProposal({ itemType: "contradiction_classification", content: { classification: "evolution" } }),
    ])
    render(<CustodianPanel onClose={() => {}} />)
    await ask("decide it")
    expect(await screen.findByText('Decide the contradiction as "My view changed"')).toBeInTheDocument()
  })

  it("reports a broken reply and lets the owner ask again", async () => {
    mockStream.mockImplementationOnce(async (_id, _content, handlers) => handlers.onError("connection lost"))
    render(<CustodianPanel onClose={() => {}} />)
    await ask("Hi")

    expect(await screen.findByRole("alert")).toHaveTextContent("The Custodian stopped: connection lost")
    await userEvent.type(screen.getByLabelText("Message to the Custodian"), "again")
    expect(screen.getByRole("button", { name: "Send" })).toBeEnabled()
  })

  it("closes on Escape", async () => {
    const onClose = vi.fn()
    render(<CustodianPanel onClose={onClose} />)
    await userEvent.type(screen.getByLabelText("Message to the Custodian"), "{Escape}")
    expect(onClose).toHaveBeenCalled()
  })
})
