"use client"

import dynamic from "next/dynamic"
import { DEMO_NODES } from "@/lib/demoGraph"
import { EnterLink } from "./EnterLink"

const ConceptMap = dynamic(() => import("@/components/planetarium/ConceptMap"), { ssr: false })

const VOICE = "font-voice text-lg leading-snug"

export function Landing() {
  return (
    <main>
      <section className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="on-shell flex flex-col justify-center bg-shell px-6 py-16 text-shell-ink sm:px-12">
          <h1 className="text-5xl font-bold text-white sm:text-6xl">LociGraph</h1>
          <p className="mt-6 max-w-[32ch] text-balance text-2xl leading-snug text-white">
            See what you think, and the evidence around it.
          </p>
          <p className="mt-4 max-w-[46ch] text-lg">
            Bring in your conversations and notes. LociGraph finds the claims you made, groups them
            into concepts, and keeps every one tied to its source.
          </p>
          <p className="mt-8">
            <EnterLink />
          </p>
        </div>
        <figure
          aria-label="An example: one concept with its claims set around it"
          className="grid bg-surface xl:grid-cols-[200px_minmax(0,1fr)_200px] xl:grid-rows-[minmax(0,1fr)_auto]"
        >
          <div className="flex h-[56dvh] flex-col bg-canvas xl:col-start-2 xl:row-start-1 xl:h-auto">
            <figcaption className="px-6 pt-5 text-muted">An example archive</figcaption>
            <div
              className="min-h-0 flex-1"
              role="img"
              aria-label="A map of eight concepts, with Memory chosen"
            >
              <ConceptMap nodes={DEMO_NODES} mode="light" selectedId="demo-concept-0" margin={1.1} />
            </div>
          </div>
          <div className="px-6 py-6 xl:col-start-1 xl:row-start-1 xl:px-5">
            <p className="mb-3 text-lg font-semibold text-reality">Reality</p>
            <p className={VOICE}>I kept a daily notebook for a year.</p>
            <p className={`mt-5 ${VOICE}`}>I forgot two birthdays in March.</p>
          </div>
          <div className="px-6 py-6 xl:col-start-3 xl:row-start-1 xl:px-5">
            <p className="mb-3 text-lg font-semibold text-perception">Perception</p>
            <p className={VOICE}>Writing things down makes them stay.</p>
          </div>
          <div className="bg-open px-6 py-6 xl:col-span-3 xl:row-start-2">
            <p className="mb-3 text-lg font-semibold text-open-ink">Left open</p>
            <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              <p className={VOICE}>I remember conversations word for word.</p>
              <p className={VOICE}>I only keep the gist of what people say.</p>
            </div>
          </div>
        </figure>
      </section>

      <section className="grid gap-x-12 gap-y-10 bg-surface px-6 py-16 sm:px-12 md:grid-cols-3">
        <div>
          <h2 className="text-2xl font-semibold text-reality">Reality</h2>
          <p className="mt-2 max-w-[46ch] text-lg">What you recorded as fact.</p>
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-perception">Perception</h2>
          <p className="mt-2 max-w-[46ch] text-lg">
            How it seemed to you. Kept apart from fact, and never mixed in.
          </p>
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-open-ink">Left open</h2>
          <p className="mt-2 max-w-[46ch] text-lg">
            When two of your claims disagree, they are set side by side. You decide whether it is a
            real conflict, a change of mind, or both.
          </p>
        </div>
      </section>

      <section className="on-shell bg-shell px-6 py-16 text-shell-ink sm:px-12">
        <h2 className="max-w-[24ch] text-3xl font-semibold text-white">Ask the Custodian</h2>
        <p className="mb-8 mt-3 max-w-[60ch] text-lg">
          It answers from your own archive. It can propose notes, claims and links, and nothing is
          saved until you accept.
        </p>
        <EnterLink />
      </section>
    </main>
  )
}
