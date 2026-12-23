"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { me } from "@/lib/api"
import { Landing } from "@/components/landing/Landing"

// Show the public page straight away and move a signed-in owner on to their map.
// me() runs in the browser because the reverse proxy does not forward the host header.
export default function RootPage() {
  const router = useRouter()

  useEffect(() => {
    me()
      .then((user) => {
        if (user) router.replace("/planetarium")
      })
      .catch((err: unknown) => console.warn("Could not check for a session", err))
  }, [router])

  return <Landing />
}
