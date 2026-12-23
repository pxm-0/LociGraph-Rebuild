import { label } from "@/lib/format"

const COLORS: Record<string, string> = {
  reality: "text-reality",
  perception: "text-perception",
  interpretation: "text-interpretation",
}

/** How a claim is held: as reality, perception or interpretation. */
export function FacetMark({ facet }: { facet: string }) {
  return <span className={`font-semibold ${COLORS[facet] ?? "text-ink"}`}>{label(facet)}</span>
}
