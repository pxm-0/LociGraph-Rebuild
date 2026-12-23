import type { Config } from "tailwindcss"

// Every colour is a CSS variable from globals.css, so light and dark stay in one place.
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: token("canvas"),
        surface: token("surface"),
        "surface-hover": token("surface-hover"),
        ink: token("ink"),
        muted: token("muted"),
        hairline: token("hairline"),
        control: token("control"),
        accent: token("accent"),
        "accent-ink": token("accent-ink"),
        shell: token("shell"),
        "shell-hover": token("shell-hover"),
        "shell-ink": token("shell-ink"),
        waiting: token("waiting"),
        reality: token("reality"),
        perception: token("perception"),
        interpretation: token("interpretation"),
        open: token("open"),
        "open-ink": token("open-ink"),
      },
      fontFamily: {
        ui: ["var(--font-ui)", "sans-serif"],
        voice: ["var(--font-voice)", "serif"],
      },
      borderRadius: { control: "6px" },
    },
  },
  plugins: [],
}
export default config
