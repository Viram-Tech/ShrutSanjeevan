// Geometry for the diagonal page fold used by FlipBook.
//
// Everything is measured in a frame whose origin is the top of the spine:
// the page being turned covers x ∈ [0, W], y ∈ [0, H], and a fully turned
// page lies at x ∈ [-W, 0]. The grabbed corner C is dragged to P; the fold
// line is the perpendicular bisector of C and P. The part of the page on C's
// side of that line is lifted and mirrored across it, showing its back.

// 2D affine transforms as [a, b, c, d, e, f], the same order as CSS matrix():
// x' = a·x + c·y + e,  y' = b·x + d·y + f
export function apply(T, p) {
  return { x: T[0] * p.x + T[2] * p.y + T[4], y: T[1] * p.x + T[3] * p.y + T[5] }
}

export function invert(T) {
  const [a, b, c, d, e, f] = T
  const det = a * d - b * c
  const ia = d / det
  const ib = -b / det
  const ic = -c / det
  const id = a / det
  return [ia, ib, ic, id, -(ia * e + ic * f), -(ib * e + id * f)]
}

export const translate = (x, y) => [1, 0, 0, 1, x, y]

// Builds the affine transform that behaves like `fn` (which must be affine).
function affineOf(fn) {
  const o = fn({ x: 0, y: 0 })
  const ex = fn({ x: 1, y: 0 })
  const ey = fn({ x: 0, y: 1 })
  return [ex.x - o.x, ex.y - o.y, ey.x - o.x, ey.y - o.y, o.x, o.y]
}

// Sutherland–Hodgman against one half-plane: keeps points q with
// sign · (q − M)·n ≥ 0.
function clipHalf(poly, M, n, sign) {
  const out = []
  const side = (q) => sign * ((q.x - M.x) * n.x + (q.y - M.y) * n.y)
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const sa = side(a)
    const sb = side(b)
    if (sa >= 0) out.push(a)
    if ((sa >= 0) !== (sb >= 0)) {
      const t = sa / (sa - sb)
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
    }
  }
  return out
}

export const cornerPoint = (W, H, corner) => ({ x: W, y: corner === 'top' ? 0 : H })
export const turnedPoint = (W, H, corner) => ({ x: -W, y: corner === 'top' ? 0 : H })

// Paper can't stretch: the grabbed corner stays within one page-width of the
// spine end on its own edge, and within a diagonal of the other spine end.
export function clampCorner(W, H, corner, P) {
  const near = { x: 0, y: corner === 'top' ? 0 : H }
  const far = { x: 0, y: corner === 'top' ? H : 0 }
  const diag = Math.hypot(W, H)
  const pull = (p, A, r) => {
    const dx = p.x - A.x
    const dy = p.y - A.y
    const d = Math.hypot(dx, dy)
    return d > r ? { x: A.x + (dx / d) * r, y: A.y + (dy / d) * r } : p
  }
  return pull(pull(P, near, W), far, diag)
}

// Everything needed to draw one moment of a turn, or null when the corner
// hasn't moved (nothing is folded).
export function computeFold(W, H, corner, rawP) {
  const C = cornerPoint(W, H, corner)
  const P = clampCorner(W, H, corner, rawP)
  const vx = C.x - P.x
  const vy = C.y - P.y
  const len = Math.hypot(vx, vy)
  if (len < 0.5) return null
  const n = { x: vx / len, y: vy / len } // points from the fold toward C
  const M = { x: (C.x + P.x) / 2, y: (C.y + P.y) / 2 }
  const rect = [
    { x: 0, y: 0 },
    { x: W, y: 0 },
    { x: W, y: H },
    { x: 0, y: H },
  ]
  const lifted = clipHalf(rect, M, n, 1) // the part that has left the page
  const flat = clipHalf(rect, M, n, -1) // the part still lying flat
  const reflect = (q) => {
    const k = 2 * ((q.x - M.x) * n.x + (q.y - M.y) * n.y)
    return { x: q.x - k * n.x, y: q.y - k * n.y }
  }
  // The back of the sheet: its content is the next page's left side, which
  // is mirrored relative to the front, then reflected over the fold — two
  // mirrors, so the picture lands the right way round.
  const backT = affineOf((q) => reflect({ x: W - q.x, y: q.y }))
  return { P, M, n, len, lifted, flat, flap: lifted.map(reflect), backT }
}

export const polygonCss = (pts) => `polygon(${pts.map((p) => `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`).join(',')})`
export const matrixCss = (T) => `matrix(${T.map((v) => +v.toFixed(5)).join(',')})`
