"use client"

import dynamic from "next/dynamic"

// The prototype runs on mock data held in the browser, so it renders on the client only.
const AppShell = dynamic(() => import("./app-shell").then((m) => m.AppShell), {
  ssr: false,
})

export function ClientApp() {
  return <AppShell />
}
