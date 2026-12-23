import Link from "next/link"

/** Every statement leads back to where it came from. */
export function SourceName({ id, names }: { id: string | null; names: ReadonlyMap<string, string> }) {
  if (id === null) return <span>No source</span>
  return (
    <Link href={`/observations?source=${id}`} className="break-words underline underline-offset-2 hover:text-ink">
      {names.get(id) ?? "Source"}
    </Link>
  )
}
