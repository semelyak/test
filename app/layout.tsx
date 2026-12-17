import type { Metadata } from "next"

import "@fontsource-variable/inter"
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"

export const metadata: Metadata = {
  title: "Shop Assistant",
  description: "Balio Shop Assistant — prototype",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="antialiased">
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
