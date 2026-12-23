import { getDashboardSummary, getDashboardTrends, listClaims, listContradictions } from "./api"
import type { DashboardSummary, DashboardTrends, TrendPoint } from "./types"

export type ActivityKind = "source" | "claim" | "contradiction"

export interface ActivityItem {
  kind: ActivityKind
  label: string
  at: string
  href: string
}

export interface DashboardData {
  summary: DashboardSummary
  trends: DashboardTrends
  activity: ActivityItem[]
}

const ACTIVITY_CAP = 8
const WEEK = 7

/** Sum of the counts over the most recent 7 points (handles < 7 gracefully). */
export function deltaThisWeek(points: TrendPoint[]): number {
  return points.slice(-WEEK).reduce((sum, p) => sum + p.count, 0)
}

/** Merge activity lists, sort newest-first by `at`, cap at 8. Pure. */
export function mergeActivity(...lists: ActivityItem[][]): ActivityItem[] {
  return lists
    .flat()
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, ACTIVITY_CAP)
}

export async function loadDashboard(): Promise<DashboardData> {
  const [summary, trends, claims, contradictions] = await Promise.all([
    getDashboardSummary(),
    getDashboardTrends(),
    listClaims({ limit: ACTIVITY_CAP }),
    listContradictions({ limit: ACTIVITY_CAP }),
  ])

  const activity = mergeActivity(
    summary.recentSources.map((s) => ({
      kind: "source" as const,
      label: s.originalFilename ?? "Unnamed source",
      at: s.importedAt ?? "",
      href: `/observations?source=${s.id}`,
    })),
    claims.map((c) => ({
      kind: "claim" as const,
      label: c.claimText,
      at: c.createdAt,
      href: `/claims/${c.id}`,
    })),
    contradictions.map((c) => ({
      kind: "contradiction" as const,
      label: c.rationale || "Two claims disagree",
      at: c.createdAt,
      href: "/contradictions",
    })),
  )

  return { summary, trends, activity }
}
