import type { Claim, Concept, Contradiction, Job, PlanetariumNode, Source } from "@/lib/types"

const CREATED = "2024-05-12T14:32:01Z"

export function makeClaim(overrides: Partial<Claim> = {}): Claim {
  return {
    id: "claim-1",
    sourceId: "src-1",
    observationId: "obs-1",
    claimText: "The user prefers small careful plans.",
    claimType: "preference",
    assertionType: "perception",
    confidence: 0.9,
    extractionMethod: "llm",
    modelName: null,
    promptVersion: null,
    status: "proposed",
    createdAt: CREATED,
    ...overrides,
  }
}

export function makeConcept(overrides: Partial<Concept> = {}): Concept {
  return {
    id: "concept-1",
    conceptName: "Careful Plans",
    conceptType: "idea",
    description: "Original description.",
    status: "active",
    createdAt: CREATED,
    claimCount: 2,
    ...overrides,
  }
}

export function makeContradiction(overrides: Partial<Contradiction> = {}): Contradiction {
  return {
    id: "c1",
    conceptId: "concept-1",
    claimA: makeClaim({ id: "claim-a", claimText: "It rained.", assertionType: "reality" }),
    claimB: makeClaim({ id: "claim-b", claimText: "It was sunny.", assertionType: "reality" }),
    similarity: 0.82,
    classification: "unresolved",
    rationale: "Both claims describe the same day's weather but disagree.",
    createdAt: CREATED,
    classifiedAt: null,
    ...overrides,
  }
}

export function makeJob(overrides: Partial<Job> = {}): Job {
  return {
    id: "job-1",
    jobType: "extract_claims",
    status: "running",
    attempts: 0,
    error: null,
    createdAt: CREATED,
    startedAt: null,
    completedAt: null,
    itemsCompleted: null,
    itemsTotal: null,
    sourceId: "src-1",
    ...overrides,
  }
}

export function makeSource(overrides: Partial<Source> = {}): Source {
  return {
    id: "src-1",
    sourceType: "json",
    originalFilename: "archive.json",
    importStatus: "VERIFIED",
    fileSizeBytes: 2048,
    importedAt: null,
    observationCount: 0,
    claimCount: 0,
    claimExtractionStatus: "waiting",
    ...overrides,
  }
}

export function makeNode(id: string, name: string, mass = 1): PlanetariumNode {
  return { id: `node-${id}`, conceptId: id, conceptName: name, mass } as PlanetariumNode
}
