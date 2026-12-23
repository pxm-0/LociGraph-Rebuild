# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One person: the owner of the archive. The app has a single account and a single password. They open it to explore what they have said and thought over time, at a desk or on a phone. A public landing page at `/` also explains the product to visitors who cannot sign in.

## Product Purpose

LociGraph turns raw personal data (chat exports, conversations, documents) into observations, evidence-bound claims, and concepts the owner approves. It keeps contradictions and revisions visible. It succeeds when the owner can move from a concept to the evidence behind it, and back, without losing their place.

The first job of the home screen is exploring concepts (confirmed 2026-12-23). Reviewing candidates, resolving contradictions, importing, and asking the Custodian sit one step away.

## Positioning

- Concepts are created and approved by the owner, not discovered automatically.
- Reality, perception and interpretation are stored as separate facets of a claim.
- Contradictions stay unresolved until the owner reviews them. The system never guesses.
- The primary interface is a planetarium: a spatial map of concepts.

## Operating Context

- Pipeline: Source → Fragment → Observation → Claim → Concept → Revision → planetarium node.
- Imports, extraction, embedding and planetarium rebuilds run as background jobs and can take minutes.
- The Custodian is a chat assistant that searches the archive and proposes changes. Nothing it proposes becomes canonical until the owner accepts it.
- Raw source files can be purged after verification.

## Capabilities and Constraints

- Planetarium node facts: position (similarity of content), mass (revisions, links, contradictions, pins), visual class (`planet`, or `black_hole` for the top tenth by mass), recency.
- Position is meaningless for concepts with no embedded claims. The interface must say so.
- The map is a disposable projection, never the source of truth.
- Claim search, extraction and the Custodian need an OpenAI key. Without one they fail and must say why.
- Frontend: Next.js 14 App Router, Tailwind 3, React Three Fiber.
- Terms to keep: Source, Observation, Claim, Concept, Contradiction, Revision, Custodian, Planetarium.

## Brand Commitments

The names LociGraph, Custodian and Planetarium. The previous Hearth and Meridian looks are retired (confirmed 2026-12-23).

## Evidence on Hand

- No testimonials, users, benchmarks or press exist. None may be invented.
- `scripts/seed_preview.py` creates 8 sample concepts for previews. They are synthetic.

## Product Principles

1. Concept first: every screen leads back to a concept.
2. Show the evidence: any statement can be traced to its source.
3. Never hide waiting work, and never report "all clear" without checking.
4. The owner decides; the system proposes.
5. Say what the map does not know.

## Accessibility & Inclusion

Every screen must work on desktop and phone (confirmed 2026-12-23). The planetarium needs a non-3D equivalent, so that every concept is reachable by keyboard and screen reader. Motion respects the reduced-motion setting.
