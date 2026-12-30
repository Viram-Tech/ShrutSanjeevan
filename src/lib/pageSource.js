// -----------------------------------------------------------------------------
// Where the reader gets its pages from. Both kinds look the same to the reader:
//   { numPages, aspect, parallel, pageBlob(pageNo, cssWidth), destroy() }
//
// Page images — each page is its own small file, so a book opens at once and
//   there is no PDF for a visitor to download. Used when a book has a page set.
// PDF — for books that have no page images yet. Drawn with PDF.js, which is
//   loaded only when it is needed.
// -----------------------------------------------------------------------------
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 2)

// A page set that can't be reached is an error, not a reason to use the PDF:
// falling back would send the visitor the whole file.
export const openPages = ({ pageSet, url }) => (pageSet ? openImages(pageSet) : openPdf(url))

// --- page images --------------------------------------------------------------
const LINK_BATCH = 12 // links asked for at a time; matches MAX_PAGES in api/book-pages.js

async function getJson(url) {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`book-pages ${r.status}`)
  return r.json()
}

// Address of a set's first page, which the Library shows as the book's cover.
const covers = new Map() // page set → promise of its link
export function coverLink(pageSet) {
  if (!covers.has(pageSet)) {
    const asked = getJson(`/api/book-pages?set=${encodeURIComponent(pageSet)}&p=1`).then((r) => r.links[1])
    asked.catch(() => covers.delete(pageSet)) // ask again next time
    covers.set(pageSet, asked)
  }
  return covers.get(pageSet)
}

async function openImages(pageSet) {
  const api = `/api/book-pages?set=${encodeURIComponent(pageSet)}`
  const { pages, width, height, sizes } = await getJson(api)
  const ordered = [...sizes].sort((a, b) => a - b)

  const batches = new Map() // batch number → promise of { page: link }
  const loading = new Map() // "size:page"  → promise of a blob on its way

  function linksFor(n) {
    const index = Math.floor((n - 1) / LINK_BATCH)
    if (!batches.has(index)) {
      const first = index * LINK_BATCH + 1
      const wanted = []
      for (let p = first; p < first + LINK_BATCH && p <= pages; p++) wanted.push(p)
      const asked = getJson(`${api}&p=${wanted.join(',')}`).then((r) => r.links)
      asked.catch(() => batches.delete(index)) // ask again next time
      batches.set(index, asked)
    }
    return batches.get(index)
  }

  async function load(size, n) {
    // One quiet retry, for a network that dropped for a moment.
    for (let attempt = 0; ; attempt++) {
      try {
        const links = await linksFor(n)
        const r = await fetch(`${links[n]}?w=${size}&fit=max&fm=webp&q=80`)
        if (!r.ok) throw new Error(`page ${n}: ${r.status}`)
        return await r.blob()
      } catch (err) {
        if (attempt > 0) throw err
      }
    }
  }

  return {
    numPages: pages,
    aspect: height / width,
    parallel: 4,
    pageBlob(n, cssWidth) {
      const need = cssWidth * pixelRatio() * 0.9 // a hair under still looks sharp
      const size = ordered.find((s) => s >= need) ?? ordered[ordered.length - 1]
      const key = `${size}:${n}`
      if (!loading.has(key)) {
        const p = load(size, n)
        loading.set(key, p)
        const done = () => loading.delete(key)
        p.then(done, done)
      }
      return loading.get(key)
    },
    destroy() {},
  }
}

// --- PDF ------------------------------------------------------------------------
let pdfjsPromise = null
function loadPdfjs() {
  if (!pdfjsPromise) {
    // The legacy build carries polyfills for newer JS the modern build assumes
    // (e.g. Map#getOrInsertComputed) — without them Safari 18 never draws a page.
    pdfjsPromise = import('pdfjs-dist/legacy/build/pdf.mjs').then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
      return pdfjs
    })
  }
  return pdfjsPromise
}

async function openPdf(url) {
  const pdfjs = await loadPdfjs()
  const doc = await pdfjs.getDocument({ url }).promise
  const first = (await doc.getPage(1)).getViewport({ scale: 1 })
  return {
    numPages: doc.numPages,
    aspect: first.height / first.width,
    parallel: 1, // each page is a full-size canvas while it draws
    async pageBlob(n, cssWidth) {
      const page = await doc.getPage(n)
      const base = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: (cssWidth / base.width) * pixelRatio() })
      const canvas = document.createElement('canvas')
      canvas.width = Math.floor(viewport.width)
      canvas.height = Math.floor(viewport.height)
      await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92))
      canvas.width = canvas.height = 0 // release the bitmap now rather than at GC
      return blob
    },
    destroy: () => doc.destroy(),
  }
}
