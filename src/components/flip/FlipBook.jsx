import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import {
  apply,
  computeFold,
  cornerPoint,
  invert,
  matrixCss,
  polygonCss,
  translate,
  turnedPoint,
} from './geometry.js'

// -----------------------------------------------------------------------------
// A manuscript shown as a book whose pages turn with a diagonal corner fold.
//
// Wide screens show the cover alone, then two-page spreads; narrow screens
// show one page at a time. A page can be dragged by any part of it (the fold
// follows the pointer), clicked, or turned with the arrow buttons / keys; a
// mouse resting near a corner lifts it slightly, inviting a turn.
//
// Every turn is modelled as "spread s turning forward to s + 1". Turning
// backward is the same motion played in reverse, starting from the fully
// turned position — so one piece of geometry (./geometry.js) draws both.
//
// Pages arrive as images (see lib/pageSource.js) and are kept in a small cache, so
// the animation itself only moves, clips and mirrors those images.
// -----------------------------------------------------------------------------

const PAPER = '#fdfaf3'
const MAX_CACHED = 16

// Spread bookkeeping. In "spread" layout spread 0 is the cover on the right,
// then [2,3], [4,5]…; in "single" layout each page is its own spread.
function layoutFor(single, n) {
  if (single) {
    return {
      count: n,
      pages: (s) => [null, s + 1],
      spreadOf: (p) => p - 1,
      rep: (s) => s + 1,
    }
  }
  return {
    count: Math.floor(n / 2) + 1,
    pages: (s) => (s === 0 ? [null, 1] : [2 * s, 2 * s + 1 <= n ? 2 * s + 1 : null]),
    spreadOf: (p) => (p <= 1 ? 0 : Math.floor(p / 2)),
    rep: (s) => (s === 0 ? 1 : 2 * s),
  }
}

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOut = (t) => 1 - Math.pow(1 - t, 3)

// One page image placed by an affine transform and clipped to a polygon
// given in frame (spine) coordinates.
function Face({ url, W, H, T, clip, blank }) {
  if (clip && clip.length < 3) return null
  const local = clip && clip.map((p) => apply(invert(T), p))
  return (
    <div
      className="absolute left-0 top-0 overflow-hidden"
      style={{
        width: W,
        height: H,
        transformOrigin: '0 0',
        transform: matrixCss(T),
        clipPath: local ? polygonCss(local) : undefined,
        background: PAPER,
      }}
    >
      {!blank &&
        (url ? (
          <img src={url} alt="" draggable={false} className="pointer-events-none block h-full w-full select-none" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sepia/40" />
          </div>
        ))}
    </div>
  )
}

// A gradient band that starts on the fold line and runs `width` px in
// direction `dir`, visible only inside `poly` (frame coordinates).
function Shade({ poly, from, dir, width, background, W, H }) {
  if (!poly || poly.length < 3 || width <= 0) return null
  const ox = 2 * W
  const oy = H
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={{
        left: -ox,
        top: -oy,
        width: 4 * W,
        height: 3 * H,
        clipPath: polygonCss(poly.map((p) => ({ x: p.x + ox, y: p.y + oy }))),
      }}
    >
      <div
        className="absolute"
        style={{
          left: from.x + ox,
          top: from.y + oy - 2 * H,
          width,
          height: 4 * H,
          transformOrigin: `0 ${2 * H}px`,
          transform: `rotate(${Math.atan2(dir.y, dir.x)}rad)`,
          background,
        }}
      />
    </div>
  )
}

export default function FlipBook({ source, page, onPageChange, zoom = 1, onError, onView }) {
  const { numPages, aspect } = source
  const reduce = useReducedMotion()
  const [rootEl, rootRef] = useState(null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  const frameRef = useRef(null)

  // --- layout ---------------------------------------------------------------
  useEffect(() => {
    if (!rootEl) return
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(rootEl)
    return () => ro.disconnect()
  }, [rootEl])

  const pad = box.w < 640 ? 16 : 48
  const single = box.w < 700 || box.w < box.h * 0.95 || numPages < 2
  const fitW = aspect
    ? Math.max(100, Math.min((box.w - pad * 2) / (single ? 1 : 2), (box.h - pad * 2) / aspect))
    : 0
  const W = Math.floor(fitW * zoom)
  const H = Math.floor(W * aspect)
  const L = layoutFor(single, numPages || 1)

  // --- which spread is shown -----------------------------------------------
  // Kept locally so a finished turn shows its new spread at once, before the
  // URL (?page=) round-trips back through the parent.
  const [view, setView] = useState(0)
  useEffect(() => {
    if (numPages) setView(Math.min(L.count - 1, Math.max(0, L.spreadOf(page || 1))))
  }, [page, numPages, single]) // eslint-disable-line react-hooks/exhaustive-deps

  const [turn, setTurnState] = useState(null) // { s, corner, p, kind }
  const turnRef = useRef(null)
  const setTurn = useCallback((t) => {
    turnRef.current = t
    setTurnState(t)
  }, [])
  const viewRef = useRef(view)
  viewRef.current = view

  useEffect(() => {
    if (!numPages) return
    const [l, r] = L.pages(view)
    onView?.([l, r].filter(Boolean))
  }, [view, numPages, single]) // eslint-disable-line react-hooks/exhaustive-deps

  // --- page images ------------------------------------------------------------
  const rw = W ? Math.ceil(W / 64) * 64 : 0 // render width, quantised so small resizes reuse images
  const cache = useRef(new Map())
  const [, setVer] = useState(0)
  const wanted = []
  if (numPages) {
    const around = [view, view + 1, view - 1, view + 2, view - 2]
    if (turn) around.unshift(turn.s, turn.s + 1)
    for (const s of around) if (s >= 0 && s < L.count) for (const p of L.pages(s)) if (p && !wanted.includes(p)) wanted.push(p)
  }
  const wantedKey = wanted.join(',')

  // Pages on screen, for telling a failure that matters from one that doesn't.
  const onScreen = useRef([])
  onScreen.current = L.pages(view)

  useEffect(() => {
    if (!rw || !wantedKey) return
    let alive = true
    const store = cache.current
    const needed = wantedKey.split(',').map(Number)
    const keep = new Set(needed.map((p) => `${p}@${rw}`))
    const queue = needed.filter((n) => !store.has(`${n}@${rw}`)) // nearest first
    const worker = async () => {
      while (alive && queue.length) {
        const n = queue.shift()
        const key = `${n}@${rw}`
        let blob
        try {
          blob = await source.pageBlob(n, rw)
        } catch (e) {
          // A page fetched ahead of time gets another chance when it is turned to.
          if (alive && onScreen.current.includes(n)) onError?.(e)
          continue
        }
        if (!alive) return
        if (store.has(key)) continue
        store.set(key, URL.createObjectURL(blob))
        // Drop the oldest images that aren't needed now.
        for (const k of store.keys()) {
          if (store.size <= MAX_CACHED) break
          if (!keep.has(k)) {
            URL.revokeObjectURL(store.get(k))
            store.delete(k)
          }
        }
        setVer((v) => v + 1)
      }
    }
    for (let i = 0; i < source.parallel; i++) worker()
    return () => {
      alive = false
    }
  }, [source, rw, wantedKey, onError])

  useEffect(() => {
    const store = cache.current
    return () => {
      for (const url of store.values()) URL.revokeObjectURL(url)
      store.clear()
    }
  }, [source])

  const urlOf = (n) => {
    if (!n) return null
    const exact = cache.current.get(`${n}@${rw}`)
    if (exact) return exact
    for (const [k, v] of cache.current) if (k.startsWith(`${n}@`)) return v // any size while the right one draws
    return null
  }

  // --- turning ----------------------------------------------------------------
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const commit = useCallback(
    (s) => {
      setTurn(null)
      setView(s)
      onPageChange?.(L.rep(s))
    },
    [L, onPageChange, setTurn]
  )

  // Moves the grabbed corner to the finished (E) or resting (C) position.
  const settle = useCallback(
    (toTurned, { lift = 0, duration } = {}) => {
      const t0 = turnRef.current
      if (!t0) return
      cancelAnimationFrame(raf.current)
      const target = toTurned ? turnedPoint(W, H, t0.corner) : cornerPoint(W, H, t0.corner)
      const from = t0.p
      const dist = Math.hypot(target.x - from.x, target.y - from.y)
      const ms = reduce ? 0 : duration ?? Math.max(180, Math.min(650, (dist / (2 * W)) * 700))
      const ease = duration ? easeInOut : easeOut
      const up = t0.corner === 'top' ? 1 : -1
      const finish = () => {
        if (t0.kind === 'hint') setTurn(null) // a lifted corner just drops back
        else commit(toTurned ? t0.s + 1 : t0.s)
      }
      if (!ms) return finish()
      const start = performance.now()
      const step = (now) => {
        const k = Math.min(1, (now - start) / ms)
        const e = ease(k)
        const p = {
          x: from.x + (target.x - from.x) * e,
          y: from.y + (target.y - from.y) * e + up * lift * H * Math.sin(Math.PI * e),
        }
        setTurn({ ...turnRef.current, p, kind: 'anim' })
        if (k < 1) raf.current = requestAnimationFrame(step)
        else finish()
      }
      raf.current = requestAnimationFrame(step)
    },
    [W, H, reduce, commit, setTurn]
  )

  const canNext = view < L.count - 1
  const canPrev = view > 0

  const next = useCallback(() => {
    if (turnRef.current?.kind === 'drag' || turnRef.current?.kind === 'anim') return
    if (viewRef.current >= L.count - 1) return
    const s = viewRef.current
    const hint = turnRef.current?.kind === 'hint' && turnRef.current.s === s ? turnRef.current : null
    setTurn({ s, corner: hint?.corner ?? 'bottom', p: hint?.p ?? cornerPoint(W, H, 'bottom'), kind: 'anim' })
    settle(true, { lift: 0.1, duration: 760 })
  }, [L.count, W, H, settle, setTurn])

  const prev = useCallback(() => {
    if (turnRef.current?.kind === 'drag' || turnRef.current?.kind === 'anim') return
    if (viewRef.current <= 0) return
    const s = viewRef.current - 1
    setTurn({ s, corner: 'bottom', p: turnedPoint(W, H, 'bottom'), kind: 'anim' })
    settle(false, { lift: 0.1, duration: 760 })
  }, [W, H, settle, setTurn])

  // Keyboard
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea, select')) return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') next()
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') prev()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev])

  // Pointer: drag anywhere on a page to turn it; click to turn; hover a
  // corner to lift it.
  const drag = useRef(null)
  const local = (e) => {
    const r = frameRef.current.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const interactive = zoom === 1 && W > 0

  const onPointerDown = (e) => {
    if (!interactive || e.button > 0) return
    if (turnRef.current && turnRef.current.kind !== 'hint') return
    const start = local(e)
    drag.current = { start, moved: false, id: e.pointerId, vx: 0, last: { x: start.x, t: performance.now() } }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const beginDrag = (d, pos) => {
    const dx = pos.x - d.start.x
    const corner = d.start.y < H / 2 ? 'top' : 'bottom'
    // Spread layout: the side you grab decides the direction. Single layout:
    // the direction you pull decides it.
    const forward = single ? dx < 0 : d.start.x >= 0
    const v = viewRef.current
    if (forward && v >= L.count - 1) return false
    if (!forward && v <= 0) return false
    const hint = turnRef.current?.kind === 'hint' ? turnRef.current : null
    const s = forward ? v : v - 1
    const base =
      hint && hint.s === s && hint.corner === corner
        ? hint.p
        : forward
          ? cornerPoint(W, H, corner)
          : turnedPoint(W, H, corner)
    cancelAnimationFrame(raf.current)
    d.turn = { s, corner, base, forward }
    return true
  }

  const onPointerMove = (e) => {
    if (!interactive) return
    const pos = local(e)
    const d = drag.current
    if (d) {
      if (!d.moved) {
        if (Math.hypot(pos.x - d.start.x, pos.y - d.start.y) < 6) return
        d.moved = true
        if (!beginDrag(d, pos)) {
          d.turn = null
          return
        }
      }
      if (!d.turn) return
      // Horizontal speed (px/ms), smoothed, so a quick flick turns the page
      // even if it didn't travel far.
      const now = performance.now()
      const dt = Math.max(1, now - d.last.t)
      d.vx = 0.6 * ((pos.x - d.last.x) / dt) + 0.4 * d.vx
      d.last = { x: pos.x, t: now }
      const { s, corner, base } = d.turn
      setTurn({ s, corner, kind: 'drag', p: { x: base.x + pos.x - d.start.x, y: base.y + pos.y - d.start.y } })
      return
    }
    // Hover hint (mouse only): lift the nearest outer corner a little.
    if (e.pointerType !== 'mouse' || reduce) return
    const t = turnRef.current
    if (t && t.kind !== 'hint') return
    const zone = Math.min(90, W * 0.22)
    const v = viewRef.current
    const corner = pos.y < H / 2 ? 'top' : 'bottom'
    const cy = corner === 'top' ? 0 : H
    const nearY = Math.abs(pos.y - cy) < zone
    const nextZone = canNext && nearY && pos.x > W - zone && pos.x <= W + 4
    const prevZone = !single && canPrev && nearY && pos.x < -W + zone && pos.x >= -W - 4
    if (nextZone || prevZone) {
      const anchor = nextZone ? cornerPoint(W, H, corner) : turnedPoint(W, H, corner)
      const s = nextZone ? v : v - 1
      // Follow the pointer, but only a short way from the corner.
      let ox = pos.x - anchor.x
      let oy = pos.y - anchor.y
      const m = Math.hypot(ox, oy)
      const max = zone * 0.7
      if (m > max) {
        ox = (ox / m) * max
        oy = (oy / m) * max
      }
      const p = { x: anchor.x + ox - (nextZone ? 6 : -6), y: anchor.y + oy - (corner === 'top' ? -6 : 6) }
      setTurn({ s, corner, kind: 'hint', p })
    } else if (t?.kind === 'hint') {
      settle(t.s !== v, { duration: 220 })
    }
  }

  const onPointerUp = (e) => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (!d.moved) {
      // A click: right side (or right part of a single page) goes forward.
      const pos = local(e)
      const forward = single ? pos.x > W * 0.35 : pos.x >= 0
      const t = turnRef.current
      if (t?.kind === 'hint') setTurn(null)
      if (forward) next()
      else prev()
      return
    }
    const t = turnRef.current
    if (!d.turn || !t || t.kind !== 'drag') return
    const fresh = performance.now() - d.last.t < 120 // still moving when released
    const flick = fresh && Math.abs(d.vx) > 0.35 ? d.vx < 0 : null
    // On a single page, the sheet only has to travel part of the way in the
    // direction it's being pulled; in a spread it must cross the spine.
    const line = single ? (d.turn.forward ? W * 0.45 : -W * 0.45) : 0
    const done = flick ?? t.p.x < line
    settle(done)
  }

  const onPointerLeave = () => {
    const t = turnRef.current
    if (!drag.current && t?.kind === 'hint') settle(t.s !== viewRef.current, { duration: 220 })
  }

  // --- drawing ---------------------------------------------------------------
  const fold = turn && W ? computeFold(W, H, turn.corner, turn.p) : null
  const s0 = turn ? turn.s : view
  const [l0, r0] = L.pages(s0)
  const [l1, r1] = turn ? L.pages(turn.s + 1) : [null, null]
  // Mid-turn, the book recentres for whichever spread the corner is nearer.
  const shown = turn ? (fold && fold.P.x < 0 ? turn.s + 1 : turn.s) : view
  const [sl, sr] = L.pages(shown)
  const offset = single ? 0 : !sl && sr ? -W / 2 : sl && !sr ? W / 2 : 0

  const boxW = Math.max(box.w, (single ? W : 2 * W) + pad * 2)
  const boxH = Math.max(box.h, H + pad * 2)
  const spineX = single ? (boxW - W) / 2 : boxW / 2

  // Page-edge stacks on the outer sides, thicker the more pages lie there.
  const leftEdges = single ? 0 : Math.min(5, Math.ceil((s0 * 2) / 24))
  const rightEdges = Math.min(5, Math.ceil(((L.count - 1 - s0) * (single ? 1 : 2)) / 24))
  const stack = (count, dir) =>
    Array.from({ length: count }, (_, i) => `${dir * (i + 1) * 1.5}px ${(i + 1) * 0.6}px 0 ${i % 2 ? '#e9e0cc' : '#d8ccb2'}`)
  const bookShadow = '0 18px 40px -14px rgba(0, 0, 0, 0.35)'

  // Fold shading strengths fade in as the page lifts and out as it lands.
  const k = fold ? Math.sin(Math.PI * Math.min(1, fold.len / (2 * W))) : 0

  useLayoutEffect(() => {
    // Centre the book in the scroll area when zooming in.
    if (rootEl && zoom > 1) {
      rootEl.scrollLeft = (rootEl.scrollWidth - rootEl.clientWidth) / 2
      rootEl.scrollTop = (rootEl.scrollHeight - rootEl.clientHeight) / 2
    }
  }, [zoom, rootEl])

  return (
    <div ref={rootRef} className={`relative h-full w-full ${zoom > 1 ? 'overflow-auto' : 'overflow-hidden'}`}>
      {W > 0 && H > 0 && (
        <div className="relative" style={{ width: boxW, height: boxH }}>
          <div
            ref={frameRef}
            className="absolute"
            style={{
              left: spineX,
              top: (boxH - H) / 2,
              width: 0,
              height: H,
              transform: `translateX(${offset}px)`,
              transition: reduce ? undefined : 'transform 450ms cubic-bezier(.3,.7,.3,1)',
            }}
          >
            {/* Slots: the paper blocks under each side, with shadow and page edges */}
            {l0 && (
              <div
                className="absolute top-0"
                style={{ left: -W, width: W, height: H, background: PAPER, boxShadow: [bookShadow, ...stack(leftEdges, -1)].join(',') }}
              />
            )}
            {(r0 || (turn && r1)) && (
              <div
                className="absolute top-0"
                style={{ left: 0, width: W, height: H, background: PAPER, boxShadow: [bookShadow, ...stack(rightEdges, 1)].join(',') }}
              />
            )}

            {/* Pages lying flat */}
            {l0 && <Face url={urlOf(l0)} W={W} H={H} T={translate(-W, 0)} />}
            {fold ? (
              <>
                {r0 && <Face url={urlOf(r0)} W={W} H={H} T={translate(0, 0)} clip={fold.flat} />}
                {r1 && <Face url={urlOf(r1)} W={W} H={H} T={translate(0, 0)} clip={fold.lifted} />}
              </>
            ) : (
              r0 && <Face url={urlOf(r0)} W={W} H={H} T={translate(0, 0)} />
            )}

            {/* Spine: the gutter darkens toward the binding */}
            {!single && l0 && (r0 || (turn && r1)) && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0"
                style={{
                  left: -W * 0.12,
                  width: W * 0.24,
                  height: H,
                  background:
                    'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(60,35,10,0.10) 38%, rgba(30,15,0,0.28) 50%, rgba(60,35,10,0.10) 62%, rgba(0,0,0,0) 100%)',
                }}
              />
            )}

            {fold && (
              <>
                {/* Shadow the lifted sheet casts on the page beneath */}
                <Shade
                  W={W}
                  H={H}
                  poly={fold.lifted}
                  from={fold.M}
                  dir={fold.n}
                  width={Math.min(W * 0.45, fold.len * 0.6 + 10)}
                  background={`linear-gradient(90deg, rgba(20,10,0,${0.45 * k}) 0%, rgba(20,10,0,${0.12 * k}) 35%, rgba(20,10,0,0) 100%)`}
                />
                {/* The flat page darkens slightly where it bends into the fold */}
                <Shade
                  W={W}
                  H={H}
                  poly={fold.flat}
                  from={fold.M}
                  dir={{ x: -fold.n.x, y: -fold.n.y }}
                  width={Math.min(60, fold.len * 0.4 + 4)}
                  background={`linear-gradient(90deg, rgba(20,10,0,${0.18 * k}) 0%, rgba(20,10,0,0) 100%)`}
                />
                {/* The back of the turning sheet */}
                <Face url={urlOf(l1)} W={W} H={H} T={fold.backT} clip={fold.flap} blank={!l1} />
                {/* Curl shading across the back: dark in the fold, a soft highlight, then flat */}
                <Shade
                  W={W}
                  H={H}
                  poly={fold.flap}
                  from={fold.M}
                  dir={{ x: -fold.n.x, y: -fold.n.y }}
                  width={Math.max(20, fold.len * 0.5)}
                  background={`linear-gradient(90deg, rgba(40,20,0,${0.3 * k}) 0%, rgba(255,250,240,${0.22 * k}) 22%, rgba(40,20,0,${0.06 * k}) 55%, rgba(40,20,0,0) 100%)`}
                />
              </>
            )}

            {/* Pointer surface over the whole open book */}
            <div
              className="absolute top-0"
              style={{
                left: single ? 0 : -W,
                width: single ? W : 2 * W,
                height: H,
                touchAction: interactive ? 'none' : 'auto',
                cursor: interactive ? (turn?.kind === 'drag' ? 'grabbing' : 'grab') : 'default',
              }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onPointerLeave={onPointerLeave}
            />
          </div>
        </div>
      )}

      {/* Arrow buttons */}
      {numPages > 1 && (
        <>
          <button
            type="button"
            onClick={prev}
            disabled={!canPrev}
            aria-label="Previous page"
            className="absolute left-2 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink/70 shadow-md ring-1 ring-black/5 transition hover:bg-white hover:text-ink disabled:pointer-events-none disabled:opacity-0 sm:left-4 sm:flex"
          >
            <span className="material-symbols-outlined">chevron_left</span>
          </button>
          <button
            type="button"
            onClick={next}
            disabled={!canNext}
            aria-label="Next page"
            className="absolute right-2 top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink/70 shadow-md ring-1 ring-black/5 transition hover:bg-white hover:text-ink disabled:pointer-events-none disabled:opacity-0 sm:right-4 sm:flex"
          >
            <span className="material-symbols-outlined">chevron_right</span>
          </button>
        </>
      )}
    </div>
  )
}
