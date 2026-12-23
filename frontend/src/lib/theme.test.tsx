import { act, render, screen } from "@testing-library/react"
import { beforeEach, expect, test } from "vitest"
import { ThemeProvider, useMode } from "./theme"

function Probe() {
  const { mode, toggle } = useMode()
  return <button onClick={toggle}>mode:{mode}</button>
}

beforeEach(() => localStorage.clear())

test("defaults to light and toggles to dark", async () => {
  render(<ThemeProvider><Probe /></ThemeProvider>)
  const btn = screen.getByRole("button")
  expect(btn).toHaveTextContent("mode:light")
  await act(async () => btn.click())
  expect(btn).toHaveTextContent("mode:dark")
  expect(document.documentElement.dataset.mode).toBe("dark")
  expect(localStorage.getItem("locigraph-mode")).toBe("dark")
})

test("keeps the choice stored by the retired dark look", () => {
  localStorage.setItem("locigraph-mode", "meridian")
  render(<ThemeProvider><Probe /></ThemeProvider>)
  expect(screen.getByRole("button")).toHaveTextContent("mode:dark")
})
