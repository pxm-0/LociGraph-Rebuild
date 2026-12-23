"use client"

import type { FormEvent } from "react"
import { useEffect, useRef, useState } from "react"
import {
  createCustodianSession,
  endCustodianSession,
  getCustodianMessages,
  listCustodianSessions,
  listLoggedItems,
  streamCustodianMessage,
} from "@/lib/api"
import { errorText, formatDateTime } from "@/lib/format"
import type { CustodianLoggedItem, CustodianMessage, CustodianSession } from "@/lib/types"
import { Icon } from "@/components/layout/Icon"
import { Button } from "@/components/ui/Button"
import { ProposalCard } from "./ProposalCard"

interface DisplayMessage {
  role: CustodianMessage["role"]
  content: string
}

function summarizeToolCall(toolName: string | null, query: string): string {
  if (toolName?.startsWith("propose_")) return "Proposed a change to your archive"
  if (toolName === "search_concepts") return `Looked up "${query}"`
  return `Searched the archive for "${query}"`
}

function toDisplay(m: CustodianMessage): DisplayMessage {
  if (m.role !== "tool") return { role: m.role, content: m.content }
  let query = ""
  try {
    query = JSON.parse(m.toolInput ?? "{}").query ?? ""
  } catch {
    // An unreadable tool call still shows, without its query.
  }
  return { role: "tool", content: summarizeToolCall(m.toolName, query) }
}

export function CustodianPanel({ onClose }: { onClose: () => void }) {
  const [sessions, setSessions] = useState<CustodianSession[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<DisplayMessage[]>([])
  const [proposals, setProposals] = useState<CustodianLoggedItem[]>([])
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  // The conversation on screen now. Replies for any other one are dropped.
  const currentId = useRef<string | null>(null)

  useEffect(() => {
    // Full screen on a phone, so it is modal there. On a desk the page beside it stays usable.
    if (window.matchMedia("(max-width: 639px)").matches) dialogRef.current?.showModal()
    else dialogRef.current?.show()
    inputRef.current?.focus()
    listCustodianSessions()
      .then(setSessions)
      .catch((err: unknown) => setError(errorText(err, "Earlier conversations did not load.")))
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" })
  }, [messages, proposals])

  function show(sessionId: string | null) {
    currentId.current = sessionId
    setActiveId(sessionId)
    setMessages([])
    setProposals([])
    setError(null)
  }

  async function refreshProposals(sessionId: string) {
    try {
      const items = await listLoggedItems(sessionId)
      if (currentId.current === sessionId) setProposals(items)
    } catch (err: unknown) {
      setError(errorText(err, "The proposals did not load."))
    }
  }

  async function switchTo(sessionId: string) {
    show(sessionId || null)
    if (!sessionId) return
    void refreshProposals(sessionId)
    try {
      const history = await getCustodianMessages(sessionId)
      if (currentId.current === sessionId) setMessages(history.map(toDisplay))
    } catch (err: unknown) {
      setError(errorText(err, "The conversation did not load."))
    }
  }

  async function send(event: FormEvent) {
    event.preventDefault()
    const content = input.trim()
    if (!content || sending) return
    setError(null)
    setSending(true)

    let sessionId = activeId
    if (sessionId === null) {
      try {
        const created = await createCustodianSession()
        setSessions((prev) => [created, ...prev])
        show(created.id)
        sessionId = created.id
      } catch (err: unknown) {
        setError(errorText(err, "The conversation did not start. Try again."))
        setSending(false)
        return
      }
    }

    const id = sessionId
    const update = (change: (prev: DisplayMessage[]) => DisplayMessage[]) => {
      if (currentId.current === id) setMessages(change)
    }
    setInput("")
    update((prev) => [...prev, { role: "user", content }, { role: "assistant", content: "" }])
    let reply = ""
    await streamCustodianMessage(id, content, {
      onToken(delta) {
        reply += delta
        const text = reply
        update((prev) => [...prev.slice(0, -1), { role: "assistant", content: text }])
      },
      onToolCall(toolName, query) {
        update((prev) => [
          ...prev.slice(0, -1),
          { role: "tool", content: summarizeToolCall(toolName, query) },
          ...prev.slice(-1),
        ])
      },
      onDone() {
        void refreshProposals(id)
      },
      onError(message) {
        setError(`The Custodian stopped: ${message}`)
      },
    })
    // Also covers a stream that closes without saying it is done.
    setSending(false)
  }

  async function endConversation() {
    if (activeId === null) return
    try {
      await endCustodianSession(activeId)
      show(null)
    } catch (err: unknown) {
      setError(errorText(err, "The conversation did not end. Try again."))
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Custodian"
      onClose={onClose}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault()
          onClose()
        }
      }}
      className="fixed inset-0 z-40 m-0 h-dvh max-h-none w-full max-w-none bg-surface p-0 text-ink sm:left-auto sm:w-[420px] sm:shadow-[-8px_0_24px_rgb(20_26_51/0.16)]"
    >
      <div className="flex h-full flex-col">
        <div className="flex h-16 shrink-0 items-center justify-between px-4">
          <h2 className="text-xl font-semibold">Custodian</h2>
          <button
            type="button"
            aria-label="Close the Custodian"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-control hover:bg-surface-hover"
          >
            <Icon name="close" />
          </button>
        </div>

        {sessions.length > 0 && (
          <div className="flex gap-2 px-4 pb-3">
            <select
              aria-label="Conversation"
              value={activeId ?? ""}
              disabled={sending}
              onChange={(event) => void switchTo(event.target.value)}
              className="field min-w-0"
            >
              <option value="">New conversation</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title ?? formatDateTime(s.startedAt)}
                </option>
              ))}
            </select>
            {activeId !== null && (
              <Button variant="ghost" disabled={sending} onClick={endConversation}>
                End
              </Button>
            )}
          </div>
        )}

        <div className="flex-1 space-y-4 overflow-y-auto border-y border-hairline px-4 py-4" aria-live="polite">
          {messages.length === 0 && (
            <p className="text-muted">
              Ask about anything in your archive. The Custodian can also propose notes, claims and
              links, and nothing is saved until you accept it.
            </p>
          )}
          {messages.map((m, i) =>
            m.role === "tool" ? (
              <p key={i} className="text-sm text-muted">
                {m.content}
              </p>
            ) : m.role === "user" ? (
              <p key={i} className="ml-8 whitespace-pre-wrap break-words rounded-control bg-canvas px-3 py-2">
                {m.content}
              </p>
            ) : (
              <p key={i} className="whitespace-pre-wrap break-words">
                {m.content || (sending ? "Thinking…" : "No answer came back.")}
              </p>
            ),
          )}
          {proposals.map((p) => (
            <ProposalCard
              key={p.id}
              item={p}
              onResolved={(resolved) =>
                setProposals((prev) => prev.map((x) => (x.id === resolved.id ? resolved : x)))
              }
            />
          ))}
          <div ref={bottomRef} />
        </div>

        {error !== null && (
          <p
            role="alert"
            className="mx-4 rounded-control border border-open-ink bg-surface px-4 py-3 text-open-ink"
          >
            {error}
          </p>
        )}
        <form onSubmit={send} className="flex shrink-0 gap-2 p-4">
          <input
            ref={inputRef}
            aria-label="Message to the Custodian"
            placeholder="Ask a question"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            className="field min-w-0"
          />
          <Button type="submit" disabled={sending || input.trim() === ""}>
            Send
          </Button>
        </form>
      </div>
    </dialog>
  )
}
