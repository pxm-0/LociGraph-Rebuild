import type { Metadata } from "next"
import { Commissioner, STIX_Two_Text } from "next/font/google"
import type { ReactNode } from "react"
import "./globals.css"

const ui = Commissioner({ subsets: ["latin", "latin-ext"], variable: "--font-ui" })
const voice = STIX_Two_Text({ subsets: ["latin", "latin-ext"], variable: "--font-voice" })

export const metadata: Metadata = {
  title: "LociGraph",
  description: "See what you think, and the evidence around it.",
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${ui.variable} ${voice.variable}`}>
      <body>{children}</body>
    </html>
  )
}
