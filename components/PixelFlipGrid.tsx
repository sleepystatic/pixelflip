'use client'

import { useEffect, useRef } from 'react'

/**
 * The faint pixel-grid texture, plus the flip: squares within RADIUS of the
 * mouse turn over to a brand colour, then turn back after it moves away.
 *
 * Two layers:
 *  - The grid LINES are plain CSS. They cost nothing, render before hydration,
 *    and are all that reduced-motion users and touch screens ever see.
 *  - The FLIPS are one <canvas> above the lines and below the content. It draws
 *    only the squares that are turning or turned, and its animation loop stops
 *    whenever nothing is moving, so an idle page does no work at all.
 *
 * Usage: the first child of a section that is `relative overflow-hidden`, with
 * the section's content above it (`relative z-10`). This layer is
 * pointer-events:none so it never eats a click; the mouse is read from the
 * section instead.
 */

const CELL = 20 // grid pitch in px; the original hero texture
const LINE = 2 // line thickness in px
const RADIUS = 90 // how far from the cursor squares flip
const FLIP_MS = 260 // one full turn over
const RIPPLE_MS = 110 // squares at the edge of the radius start this much later
const LINGER_MS = 170 // a square stays turned this long after the cursor leaves it

// Back faces: brand colours, translucent so the purple still reads through.
const FACES = [
  'rgba(255, 255, 255, 0.55)',
  'rgba(102, 126, 234, 0.85)', // #667eea
  'rgba(45, 55, 72, 0.5)', // #2D3748
  'rgba(72, 187, 120, 0.75)', // #48BB78, the dashboard's "go" green
  'rgba(247, 250, 252, 0.3)', // #F7FAFC
]
// The face a square shows while it starts to turn: its own tile colour.
const FRONT = 'rgba(118, 75, 162, 0.4)' // #764ba2

const GRID_LINES = {
  backgroundImage: `linear-gradient(to right, #764ba2 ${LINE}px, transparent ${LINE}px),
    linear-gradient(to bottom, #764ba2 ${LINE}px, transparent ${LINE}px)`,
  backgroundSize: `${CELL}px ${CELL}px`,
}

/** Stable per-square randomness: which colour, and which axis it turns about. */
function squareHash(col: number, row: number): number {
  return (Math.imul(col + 1, 73856093) ^ Math.imul(row + 1, 19349663)) >>> 0
}

export function PixelFlipGrid() {
  const layerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const layer = layerRef.current
    const canvas = canvasRef.current
    if (!layer || !canvas) return
    const host = layer.parentElement
    const ctx = canvas.getContext('2d')
    if (!host || !ctx) return
    // Decoration only: honour reduced motion, and skip screens with no hover.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return

    let width = 0
    let height = 0
    let cols = 0
    let rows = 0
    let raf = 0
    let last = 0
    let pointer: { x: number; y: number } | null = null

    // Per square, keyed row * cols + col:
    const turn = new Map<number, number>() // 0 = face up ... 1 = turned over
    const under = new Map<number, number>() // inside the radius -> when it may start turning
    const release = new Map<number, number>() // just left the radius -> when it turns back

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      const size = CELL - LINE
      turn.forEach((p, key) => {
        if (p <= 0) return
        const col = key % cols
        const row = (key - col) / cols
        const hash = squareHash(col, row)
        // A 2D "card flip": the square squashes to nothing at the half-way point,
        // swaps faces there, and opens back out.
        const span = size * Math.abs(Math.cos(Math.PI * p))
        const x = col * CELL + LINE
        const y = row * CELL + LINE
        ctx.fillStyle = p < 0.5 ? FRONT : FACES[(hash >>> 4) % FACES.length]
        if (hash & 1) ctx.fillRect(x + (size - span) / 2, y, span, size)
        else ctx.fillRect(x, y + (size - span) / 2, size, span)
      })
    }

    const tick = (now: number) => {
      const step = (last ? Math.min(now - last, 64) : 16) / FLIP_MS
      last = now
      let moving = false
      turn.forEach((p, key) => {
        let goal = 0
        const start = under.get(key)
        if (start !== undefined) {
          if (now >= start) goal = 1
          else moving = true
        } else {
          const back = release.get(key)
          if (back !== undefined) {
            if (now < back && p > 0) {
              goal = 1
              moving = true
            } else {
              release.delete(key)
            }
          }
        }
        const next = goal > p ? Math.min(1, p + step) : Math.max(0, p - step)
        if (next !== goal) moving = true
        if (next === 0 && start === undefined && !release.has(key)) turn.delete(key)
        else turn.set(key, next)
      })
      draw()
      if (moving) {
        raf = requestAnimationFrame(tick)
      } else {
        raf = 0
        last = 0
      }
    }

    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }

    // Which squares are inside the radius right now. Re-run on scroll too, since
    // the page can move under a cursor that never moved.
    const hitTest = () => {
      const now = performance.now()
      const inside = new Set<number>()
      if (pointer) {
        const rect = canvas.getBoundingClientRect()
        const mx = pointer.x - rect.left
        const my = pointer.y - rect.top
        const c0 = Math.max(0, Math.floor((mx - RADIUS) / CELL))
        const c1 = Math.min(cols - 1, Math.floor((mx + RADIUS) / CELL))
        const r0 = Math.max(0, Math.floor((my - RADIUS) / CELL))
        const r1 = Math.min(rows - 1, Math.floor((my + RADIUS) / CELL))
        for (let row = r0; row <= r1; row++) {
          for (let col = c0; col <= c1; col++) {
            const dist = Math.hypot(col * CELL + CELL / 2 - mx, row * CELL + CELL / 2 - my)
            if (dist > RADIUS) continue
            const key = row * cols + col
            inside.add(key)
            if (!under.has(key)) under.set(key, now + (dist / RADIUS) * RIPPLE_MS)
            release.delete(key)
            if (!turn.has(key)) turn.set(key, 0)
          }
        }
      }
      under.forEach((_, key) => {
        if (!inside.has(key)) {
          under.delete(key)
          release.set(key, now + LINGER_MS)
        }
      })
      wake()
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      pointer = { x: e.clientX, y: e.clientY }
      hitTest()
    }
    const onLeave = () => {
      pointer = null
      hitTest()
    }
    const onScroll = () => {
      if (pointer) hitTest()
    }

    const resize = () => {
      const rect = layer.getBoundingClientRect()
      width = rect.width
      height = rect.height
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      cols = Math.ceil(width / CELL)
      rows = Math.ceil(height / CELL)
      // Keys are row * cols + col, so a new column count invalidates them all.
      turn.clear()
      under.clear()
      release.clear()
      draw()
    }

    const observer = new ResizeObserver(resize)
    observer.observe(layer)
    resize()
    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerleave', onLeave)
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      observer.disconnect()
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div className="absolute inset-0 opacity-10" style={GRID_LINES} />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  )
}
