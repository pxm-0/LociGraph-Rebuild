import { expect, test } from "vitest"
import { ApiError } from "./api"
import { errorText } from "./format"

test.each([
  [new ApiError(409, "source has claims"), "source has claims"],
  [new ApiError(500, "search failed"), "Try again."],
  [new TypeError("Failed to fetch"), "Try again."],
  ["not an error", "Try again."],
])("explains %s", (err, text) => {
  expect(errorText(err, "Try again.")).toBe(text)
})
