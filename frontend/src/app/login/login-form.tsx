"use client"

import { useRouter } from "next/navigation"
import type { FormEvent } from "react"
import { useState } from "react"
import { ApiError, login } from "@/lib/api"
import { Button } from "@/components/ui/Button"

export function LoginForm() {
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      await login(password)
      router.replace("/planetarium")
    } catch (err: unknown) {
      setError(
        err instanceof ApiError && err.status === 401
          ? "That password is not right. Try again."
          : err instanceof ApiError && err.status === 429
            ? err.message
            : "The archive did not answer. Check your connection and try again.",
      )
      setPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-sm">
      <label htmlFor="password" className="mb-2 block text-lg font-semibold">
        Password
      </label>
      <input
        id="password"
        type="password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        autoComplete="current-password"
        aria-invalid={error !== null}
        aria-describedby={error !== null ? "login-error" : undefined}
        className="field"
      />
      {error !== null && (
        <p id="login-error" role="alert" className="mt-2 font-semibold text-open-ink">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="mt-5 w-full">
        {pending ? "Opening…" : "Open the archive"}
      </Button>
    </form>
  )
}
