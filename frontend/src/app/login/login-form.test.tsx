import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, test, vi } from "vitest"

const push = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: push, push }) }))
const login = vi.fn().mockResolvedValue({ userId: "u1" })
vi.mock("@/lib/api", () => ({ login: (...a: unknown[]) => login(...a), ApiError: class extends Error {} }))

import { ApiError } from "@/lib/api"
import { LoginForm } from "./login-form"

test("submits password and opens the map on success", async () => {
  render(<LoginForm />)
  await userEvent.type(screen.getByLabelText(/password/i), "secret")
  await userEvent.click(screen.getByRole("button", { name: /open the archive/i }))
  expect(login).toHaveBeenCalledWith("secret")
  await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/planetarium"))
})

test("shows an error message on 401", async () => {
  login.mockRejectedValueOnce(Object.assign(new Error("bad"), { status: 401 }))
  render(<LoginForm />)
  await userEvent.type(screen.getByLabelText(/password/i), "nope")
  await userEvent.click(screen.getByRole("button", { name: /open the archive/i }))
  expect(await screen.findByRole("alert")).toBeInTheDocument()
})

test("shows the server's message when there were too many attempts", async () => {
  const message = "Too many sign-in attempts. Try again in 15 minutes."
  login.mockRejectedValueOnce(Object.assign(new ApiError(429, message), { status: 429, message }))
  render(<LoginForm />)
  await userEvent.type(screen.getByLabelText(/password/i), "nope")
  await userEvent.click(screen.getByRole("button", { name: /open the archive/i }))
  expect(await screen.findByRole("alert")).toHaveTextContent(message)
})
