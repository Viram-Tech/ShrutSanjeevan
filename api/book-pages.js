// -----------------------------------------------------------------------------
// GET /api/book-pages?set=<id>             → { pages, width, height, sizes }
// GET /api/book-pages?set=<id>&p=1,2,3     → { links: { 1: url, … } }
//
// Tells the Library reader where the few pages it needs next are.
//
// Page images live in Sanity, where the images themselves are public but carry
// no hint of which book or page they are. The order is kept in a private Sanity
// document that only this function (and signed-in staff) can read, and it is
// handed out a few pages at a time. Uploading is done in the Studio project:
// see its lib/uploadPages.ts.
//
// Needs SANITY_READ_TOKEN: a Sanity API token with the Viewer role.
// -----------------------------------------------------------------------------
import { SANITY } from '../src/config.js'

const MAX_PAGES = 12 // per request; matches LINK_BATCH in src/lib/pageSource.js
const SIZES = [160, 1000, 1600, 2000] // widths the reader may ask Sanity for

const QUERY = '*[_id == $id][0]{ width, height, "pages": pages[].asset->url }'

// A finished set never changes (a new upload gets a new id), so it can be kept
// for as long as this instance of the function lives.
const known = new Map()

async function getSet(id) {
  if (known.has(id)) return known.get(id)
  const url = new URL(
    `https://${SANITY.projectId}.api.sanity.io/v2024-01-01/data/query/${SANITY.dataset || 'production'}`,
  )
  url.searchParams.set('query', QUERY)
  url.searchParams.set('$id', JSON.stringify(`bookPages.${id}`))
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.SANITY_READ_TOKEN}` },
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`Sanity answered ${res.status}`)
  const { result } = await res.json()
  if (!result?.pages?.length || result.pages.some((u) => !u)) return null
  known.set(id, result)
  return result
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' })
  const params = new URL(req.url, 'http://local').searchParams
  const id = params.get('set') || ''
  res.setHeader('Cache-Control', 'no-store')

  if (!/^[a-f0-9]{24}$/.test(id)) return res.status(400).json({ error: 'bad_request' })
  if (!process.env.SANITY_READ_TOKEN) {
    console.error('[book-pages] SANITY_READ_TOKEN is not set')
    return res.status(503).json({ error: 'not_configured' })
  }

  try {
    const set = await getSet(id)
    if (!set) return res.status(404).json({ error: 'not_found' })
    const { width, height, pages } = set
    if (!params.has('p')) return res.status(200).json({ pages: pages.length, width, height, sizes: SIZES })

    const wanted = [...new Set(params.get('p').split(',').map(Number))]
    const valid =
      wanted.length <= MAX_PAGES &&
      wanted.every((n) => Number.isInteger(n) && n >= 1 && n <= pages.length)
    if (!valid) return res.status(400).json({ error: 'bad_request' })
    return res.status(200).json({ links: Object.fromEntries(wanted.map((n) => [n, pages[n - 1]])) })
  } catch (err) {
    console.error('[book-pages]', err)
    return res.status(502).json({ error: 'unavailable' })
  }
}
