import Link from "next/link"

// One owner, one password: this leads to sign-in, not to a sign-up.
export function EnterLink() {
  return (
    <Link
      href="/login"
      className="inline-flex min-h-12 items-center rounded-control bg-waiting px-6 text-lg font-semibold text-[#141a33] hover:brightness-95"
    >
      Open the archive
    </Link>
  )
}
