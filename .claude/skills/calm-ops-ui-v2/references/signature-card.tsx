"use client"

import { IconArrowUpRight } from "@tabler/icons-react"
import type * as React from "react"

import { cn } from "@/lib/utils"

/*
 * The board's one luminous moment (Ron Design "signature"): a Dusk mesh card
 * with grain, a dot-matrix hero number and a dot-row micro-glyph.
 * Everything around it stays neutral so this is the only thing that glows.
 */

/* 5×7 dot-matrix digits, one string per row. */
const DIGITS: Record<string, string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
}

/** A number drawn as round dots; unlit dots stay faintly visible, like a real matrix. */
export function DotNumber({
  value,
  dot = 3.4,
  pitch = 8,
  className,
}: {
  value: number | string
  dot?: number
  pitch?: number
  className?: string
}) {
  const chars = String(value).split("")
  const gap = pitch * 1.5
  const charW = 5 * pitch
  const width =
    chars.length * charW +
    (chars.length - 1) * (gap - pitch) +
    (pitch - 2 * dot)
  const height = 7 * pitch - (pitch - 2 * dot)
  let col = 0
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={String(value)}
      className={cn("overflow-visible", className)}
    >
      {chars.map((ch, ci) => {
        const rows = DIGITS[ch]
        const x0 = ci * (charW + gap - pitch)
        if (!rows) return null
        return rows.flatMap((row, r) =>
          row.split("").map((bit, c) => {
            const lit = bit === "1"
            const delay = (col++ % 64) * 9
            return (
              <circle
                key={`${ci}-${r}-${c}`}
                cx={x0 + c * pitch + dot}
                cy={r * pitch + dot}
                r={dot}
                className={cn(
                  "fill-current",
                  lit ? "signature-dot opacity-100" : "opacity-[0.13]"
                )}
                style={
                  lit
                    ? ({ "--d": `${delay}ms` } as React.CSSProperties)
                    : undefined
                }
              />
            )
          })
        )
      })}
    </svg>
  )
}

/** Dot-row glyph: one dot per job, filled when it is at risk. */
function DotRow({ total, filled }: { total: number; filled: number }) {
  return (
    <div
      className="mb-1 grid max-w-[50%] grid-flow-col grid-rows-2 gap-1"
      aria-hidden
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={cn(
            "size-1.5 rounded-full",
            i < filled ? "bg-white" : "ring-1 ring-white/35 ring-inset"
          )}
        />
      ))}
    </div>
  )
}

export function SignatureCard({
  value,
  total,
  hint,
  onOpen,
  interactive,
}: {
  value: number
  total: number
  hint: string
  onOpen: () => void
  interactive: boolean
}) {
  return (
    <button
      type="button"
      disabled={!interactive}
      onClick={onOpen}
      aria-label={`${value} jobs will miss their date. ${hint}. Show them`}
      className="group/sig relative isolate flex min-h-[188px] w-full flex-col overflow-hidden rounded-[22px] bg-[#2A2F3A] p-5 text-left text-white transition-transform duration-150 ease-out active:scale-[0.99] disabled:cursor-default"
    >
      {/* Dusk mesh: blobs cluster top-right; bottom-left stays calm for the text. */}
      <span aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <span className="absolute -top-[30%] -right-[10%] h-[95%] w-[70%] rounded-full bg-[#5C8FB8] blur-[48px]" />
        <span className="absolute top-[18%] right-[28%] h-[55%] w-[34%] rounded-full bg-[#D9954F] opacity-90 blur-[44px]" />
        <span className="absolute -right-[8%] -bottom-[30%] h-[70%] w-[45%] rounded-full bg-[#B9B4C8] opacity-70 blur-[50px]" />
        <span className="absolute -bottom-[45%] -left-[20%] h-[100%] w-[65%] rounded-full bg-[#1E3D5A] blur-[50px]" />
        <span className="absolute inset-0 grain opacity-[0.22] mix-blend-overlay" />
      </span>

      <span className="flex items-start gap-3">
        <span className="flex-1 font-heading text-sm leading-5 tracking-tight text-balance">
          <span className="text-white/60">Jobs that</span>{" "}
          <span className="font-medium">will miss their date</span>
        </span>
        {interactive && (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-[#2A2F3A] transition-transform duration-200 ease-out group-hover/sig:translate-x-0.5 group-hover/sig:-translate-y-0.5">
            <IconArrowUpRight className="size-4" aria-hidden />
          </span>
        )}
      </span>

      <span className="flex-1" />

      <span className="flex items-end justify-between gap-4">
        <span className="flex items-end gap-2">
          <DotNumber value={value} dot={4} pitch={9.5} />
          <span className="mb-0.5 text-sm text-white/55">jobs</span>
        </span>
        <DotRow total={total} filled={value} />
      </span>
      <span className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-[13px]">
        <span className="text-white/70">{hint}</span>
        <span className="shrink-0 text-xs text-white/50 tabular">
          {value} of {total} due in 2 weeks
        </span>
      </span>
    </button>
  )
}
