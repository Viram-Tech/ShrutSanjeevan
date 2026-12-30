import { useCallback, useEffect, useRef, useState } from 'react'
import Dialog from './Dialog.jsx'
import FlipBook from './flip/FlipBook.jsx'
import { openPages } from '../lib/pageSource.js'

// -----------------------------------------------------------------------------
// Library reader: a manuscript opens as a book whose pages turn with a diagonal
// corner fold (see ./flip/FlipBook.jsx) — cover first, then two-page spreads
// on wide screens, one page at a time on phones.
//
// Pages come from ../lib/pageSource.js: separate page images where a book has
// them, its PDF where it doesn't. If pages can't be loaded the reader says so
// and offers to try again; it never falls back to showing the PDF file itself,
// which would hand the visitor a download button.
//
// `page` is controlled by the parent (it lives in the URL as ?page=), which is
// what makes a copied link land on the exact page being read.
// -----------------------------------------------------------------------------

const ZOOMS = [1, 1.5, 2, 3]

// Small page preview for the folio strip; only renders once scrolled into view.
function Thumb({ source, pageNo, active, onPick }) {
  const holder = useRef(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = holder.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisible(true), {
      rootMargin: '200px',
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const [src, setSrc] = useState(null)
  useEffect(() => {
    if (!visible) return
    let alive = true
    let made
    source.pageBlob(pageNo, 56).then(
      (blob) => {
        if (alive) setSrc((made = URL.createObjectURL(blob)))
      },
      () => {} // a missing preview still shows its page number
    )
    return () => {
      alive = false
      if (made) URL.revokeObjectURL(made)
    }
  }, [visible, source, pageNo])
  useEffect(() => {
    if (active) holder.current?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [active])
  return (
    <button
      ref={holder}
      type="button"
      onClick={() => onPick(pageNo)}
      aria-label={`Page ${pageNo}`}
      aria-current={active ? 'page' : undefined}
      className={`relative flex h-[76px] w-[60px] shrink-0 items-center justify-center overflow-hidden rounded-sm bg-[#efe2c2] p-0.5 transition ${
        active ? 'ring-2 ring-oxblood' : 'opacity-70 ring-1 ring-brass/50 hover:opacity-100'
      }`}
    >
      {src && <img src={src} alt="" draggable={false} className="block max-h-full max-w-full" />}
      <span className="absolute bottom-0.5 right-1 text-[9px] font-semibold text-sepia/80">{pageNo}</span>
    </button>
  )
}

export default function ManuscriptReader({
  open,
  title,
  pageSet,
  url,
  page = 1,
  onPageChange,
  onClose,
  shareUrl,
}) {
  const [source, setSource] = useState(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const numPages = source?.numPages ?? 0
  const [zoom, setZoom] = useState(1)
  const [toast, setToast] = useState('')
  const [visible, setVisible] = useState([]) // page numbers on screen

  // Load (or reload) the pages whenever the reader opens on a new book.
  useEffect(() => {
    if (!open || !(pageSet || url)) return
    let alive = true
    let opened
    setSource(null)
    setFailed(false)
    setZoom(1)
    openPages({ pageSet, url }).then(
      (s) => {
        if (!alive) return s.destroy()
        opened = s
        setSource(s)
      },
      () => alive && setFailed(true)
    )
    return () => {
      alive = false
      opened?.destroy()
    }
  }, [open, pageSet, url, attempt])

  const current = Math.min(Math.max(1, page || 1), numPages || 1)

  const fail = useCallback(() => setFailed(true), [])

  // Escape closes; arrow keys are handled by the book.
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const share = async () => {
    const link = shareUrl || window.location.href
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title, url: link })
        return
      } catch {
        /* dismissed — fall through to copying */
      }
    }
    try {
      await navigator.clipboard.writeText(link)
      setToast('Link copied')
    } catch {
      setToast(link)
    }
  }
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2200)
    return () => clearTimeout(t)
  }, [toast])

  const iconBtn =
    'flex h-9 w-9 items-center justify-center rounded-full text-ink/70 transition-colors hover:bg-black/5 hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent'

  return (
    <Dialog
      open={open}
      onClose={onClose}
      ariaLabel={title}
      overlayClassName="!p-0 sm:!p-4"
      panelClassName="reader-protect flex h-[100dvh] w-full max-w-6xl select-none flex-col overflow-hidden bg-[#f6f5f2] sm:h-[94vh] sm:rounded-xl"
    >
      {/* Top bar */}
      <div className="flex items-center gap-2 border-b border-black/10 px-3 py-2 sm:px-4">
        <div className="min-w-0 flex-1">
          <p className="truncate font-headline-md text-[17px] text-ink sm:text-[19px]">{title}</p>
        </div>
        {!failed && (
          <div className="hidden items-center gap-1 sm:flex">
            <button
              type="button"
              className={iconBtn}
              onClick={() => setZoom((z) => ZOOMS[Math.max(0, ZOOMS.indexOf(z) - 1)])}
              disabled={zoom === ZOOMS[0]}
              aria-label="Zoom out"
            >
              <span className="material-symbols-outlined text-[20px]">zoom_out</span>
            </button>
            <span className="w-10 text-center text-xs text-ink/60">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              className={iconBtn}
              onClick={() => setZoom((z) => ZOOMS[Math.min(ZOOMS.length - 1, ZOOMS.indexOf(z) + 1)])}
              disabled={zoom === ZOOMS[ZOOMS.length - 1]}
              aria-label="Zoom in"
            >
              <span className="material-symbols-outlined text-[20px]">zoom_in</span>
            </button>
          </div>
        )}
        <button type="button" className={iconBtn} onClick={share} aria-label="Share link to this page" title="Share">
          <span className="material-symbols-outlined text-[20px]">share</span>
        </button>
        <button type="button" className={iconBtn} onClick={onClose} aria-label="Close">
          <span className="material-symbols-outlined">close</span>
        </button>
      </div>

      {/* Stage */}
      {failed ? (
        <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
          <p className="text-ink/70">This book couldn’t be loaded. Please check your connection and try again.</p>
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className="rounded-lg bg-primary px-4 py-2 font-label-md text-label-md text-straw shadow-sm transition-colors hover:bg-maroon-dark"
          >
            Try again
          </button>
        </div>
      ) : (
        <div
          // Books are for reading only: no "Save image as…" menu on the pages.
          onContextMenu={(e) => e.preventDefault()}
          className="relative min-h-0 flex-1"
          style={{
            background:
              'radial-gradient(75% 70% at 50% 45%, #f3f2ef 0%, #e4e2de 100%)',
          }}
        >
          {source ? (
            <FlipBook
              source={source}
              page={current}
              onPageChange={(p) => onPageChange?.(p)}
              zoom={zoom}
              onError={fail}
              onView={setVisible}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-ink/50">Opening book…</div>
          )}

          {toast && (
            <div className="pointer-events-none absolute left-1/2 top-4 z-20 max-w-[90%] -translate-x-1/2 truncate rounded-full bg-ink/85 px-4 py-2 text-sm text-white">
              {toast}
            </div>
          )}
        </div>
      )}

      {/* Folio strip */}
      {!failed && numPages > 0 && (
        <div className="border-t border-black/10 px-3 py-2">
          <div className="mb-1.5 text-center text-xs tracking-[0.18em] text-ink/55">
            PAGE {visible.length > 1 ? `${visible[0]}–${visible[1]}` : visible[0] ?? current} / {numPages}
          </div>
          {numPages > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {Array.from({ length: numPages }, (_, i) => (
                <Thumb
                  key={i}
                  source={source}
                  pageNo={i + 1}
                  active={visible.includes(i + 1)}
                  onPick={(p) => onPageChange?.(p)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </Dialog>
  )
}
