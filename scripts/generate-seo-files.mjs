// -----------------------------------------------------------------------------
// Generate the search-engine (SEO) and AI-assistant (AEO) files after a
// production build:
//   SEO   robots.txt, sitemap.xml, one HTML file per page with that page's own
//         title, description, canonical and structured data, and 404.html
//   AEO   llms.txt, llms-full.txt, index.html.md, and each page's words inside
//         <noscript>, because most AI crawlers don't run JavaScript
//
//   npm run build          (runs automatically — see package.json)
//   node scripts/generate-seo-files.mjs
//
// Both files must carry the site's real domain, so they are generated from
// SITE_URL in src/config.js rather than checked in by hand. That keeps one
// source of truth: change the domain there and these follow.
//
// robots.txt tells crawlers what to fetch; sitemap.xml lists the pages worth
// indexing. Submit the sitemap once in Google Search Console
// (https://search.google.com/search-console) and Bing Webmaster Tools.
// -----------------------------------------------------------------------------
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

import { SITE_URL } from '../src/config.js'
import { seo } from '../src/data/seo.js'
import { translations } from '../src/data/translations.js'

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')

// Public pages, most important first. `changefreq` and `priority` are hints
// only — search engines weigh them lightly, but they cost nothing to state.
//
// /requests and /intro-demo are deliberately absent: they are marked noindex in
// src/data/seo.js, and a sitemap must never advertise a page you don't want
// indexed. Add new public routes here when you add them to src/App.jsx.
const ROUTES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/library', changefreq: 'weekly', priority: '0.9' },
  { path: '/search', changefreq: 'weekly', priority: '0.9' },
  { path: '/about', changefreq: 'monthly', priority: '0.7' },
  { path: '/contact', changefreq: 'yearly', priority: '0.5' },
]

const base = SITE_URL.replace(/\/$/, '')
const lastmod = new Date().toISOString().slice(0, 10)

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ROUTES.map(
  (r) => `  <url>
    <loc>${base}${r.path === '/' ? '/' : r.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`,
).join('\n')}
</urlset>
`

const robots = `# https://www.robotstxt.org/robotstxt.html
User-agent: *
Allow: /

# A visitor's own request list and the internal animation demo have nothing
# useful to show someone arriving from a search engine.
Disallow: /requests
Disallow: /intro-demo

Sitemap: ${base}/sitemap.xml
`

if (!existsSync(DIST)) mkdirSync(DIST, { recursive: true })
writeFileSync(join(DIST, 'sitemap.xml'), sitemap)
writeFileSync(join(DIST, 'robots.txt'), robots)

// -----------------------------------------------------------------------------
// The words of each page, in English, as Markdown. Everything comes from
// src/data (seo.js and translations.js), so a change there reaches these files
// on the next build. Contact numbers are not repeated: they live on /contact.
// -----------------------------------------------------------------------------
const t = translations.en
const h = t.home
const link = (path) => `${base}${path}`
const steps = (list) => list.map((x, i) => `${i + 1}. ${x.title}: ${x.text}`).join('\n')

const PAGES = [
  {
    path: '/', key: 'home', name: t.nav.home, type: 'WebPage',
    body: `${h.heroLead}

### ${h.search.title}

${h.search.intro}

${steps(h.search.steps)}

### ${h.read.title}

${h.read.intro}

${steps(h.read.steps)}

### ${h.gurudevsTitle}

${h.gurudevs.map((g) => `- ${g.title} ${g.name}: ${g.bio}`).join('\n')}`,
  },
  {
    path: '/library', key: 'library', name: t.nav.library, type: 'CollectionPage',
    body: `${t.libraryPage.subtitle}

${h.read.intro}`,
  },
  {
    path: '/search', key: 'search', name: t.nav.archive, type: 'CollectionPage',
    body: `${t.catalogue.subtitle}

${steps(h.search.steps)}

A link can open a search directly: ${link('/search?q=kalpasutra')} searches the archive for "kalpasutra", in Latin or Devanagari script.`,
  },
  {
    path: '/about', key: 'about', name: t.about.eyebrow.split(' · ').pop(), type: 'AboutPage',
    body: `${t.about.quote}

${t.about.aboutPara1}

${t.about.aboutPara2}

${t.about.stats.map((x) => `- ${x.label}: ${x.value}`).join('\n')}

### ${t.about.vision.title}

${t.about.vision.statement}

${t.about.vision.body}

### ${t.about.mission.title}

${t.about.mission.statement}

${t.about.mission.body}`,
  },
  {
    path: '/contact', key: 'contact', name: t.nav.contact, type: 'ContactPage',
    body: `${seo.contact.description}

The phone numbers and email addresses of the trust and its help desk are on this page: ${link('/contact')}`,
  },
]

const llms = `# Shrutsanjivan

> ${h.heroLead}

The site is in English, Hindi and Gujarati at the same addresses; the reader picks the language on the page. Requesting a manuscript has no payment step.

## Pages

${PAGES.map((p) => `- [${p.name}](${link(p.path)}): ${seo[p.key].description}`).join('\n')}

## Full text

- [The site's pages as one text file](${link('/llms-full.txt')})
- [The front page in Markdown](${link('/index.html.md')})
`
writeFileSync(join(DIST, 'llms.txt'), llms)
writeFileSync(join(DIST, 'index.html.md'), `# ${seo.home.title}\n\n${link('/')}\n\n${PAGES[0].body.replace(/^### /gm, '## ')}\n`)
writeFileSync(
  join(DIST, 'llms-full.txt'),
  `${llms.slice(0, llms.indexOf('## Pages')).trim()}\n${PAGES.map((p) => `\n---\n\n## ${p.name}\n\n${link(p.path)}\n\n${p.body}\n`).join('')}`,
)

// -----------------------------------------------------------------------------
// One HTML file per page. The app is the same in all of them; only the <head>
// and the <noscript> words differ, so a crawler that doesn't run JavaScript
// still gets the right title, canonical address and text. Seo.jsx updates the
// same tags in place once the app starts.
// -----------------------------------------------------------------------------
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const toHtml = (md) =>
  md
    .split('\n\n')
    .map((block) => {
      if (block.startsWith('### ')) return `<h2>${esc(block.slice(4))}</h2>`
      if (/^(- |\d+\. )/.test(block)) {
        const tag = block.startsWith('- ') ? 'ul' : 'ol'
        return `<${tag}>${block.split('\n').map((l) => `<li>${esc(l.replace(/^(- |\d+\. )/, ''))}</li>`).join('')}</${tag}>`
      }
      return `<p>${esc(block)}</p>`
    })
    .join('')

const organisation = {
  '@type': 'Organization',
  '@id': link('/#organization'),
  name: 'Shrutsanjivan',
  url: link('/'),
  logo: link('/logo.png'),
  description: seo.home.description,
  parentOrganization: { '@type': 'Organization', name: 'Ratnatrayee Trust' },
}
const website = {
  '@type': 'WebSite',
  '@id': link('/#website'),
  name: 'Shrutsanjivan',
  url: link('/'),
  inLanguage: ['en', 'hi', 'gu'],
  publisher: { '@id': link('/#organization') },
  potentialAction: {
    '@type': 'SearchAction',
    target: { '@type': 'EntryPoint', urlTemplate: link('/search?q={search_term_string}') },
    'query-input': 'required name=search_term_string',
  },
}

// Swaps one tag's value, and stops the build if index.html no longer has it.
const swap = (html, re, value) => {
  if (!re.test(html)) throw new Error(`[seo] index.html no longer matches ${re}`)
  return html.replace(re, (_, before) => before + esc(value))
}

const indexPath = join(DIST, 'index.html')
if (existsSync(indexPath)) {
  const shell = readFileSync(indexPath, 'utf8')
  const render = (meta, { url, extra = '', words = '' }) => {
    let html = shell
    html = swap(html, /(<title>)[^<]*/, meta.title)
    html = swap(html, /(name="description"\s+content=")[^"]*/, meta.description)
    html = swap(html, /(property="og:title"\s+content=")[^"]*/, meta.title)
    html = swap(html, /(property="og:description"\s+content=")[^"]*/, meta.description)
    // Link scrapers (WhatsApp, X, Slack) need an ABSOLUTE og:image.
    html = swap(html, /(property="og:image"\s+content=")[^"]*/, link(meta.image ?? seo.home.image))
    const tags = url
      ? `<link rel="canonical" href="${url}" />\n    <meta property="og:url" content="${url}" />\n    `
      : ''
    const robotsTag = meta.noindex ? '<meta name="robots" content="noindex, follow" />\n    ' : ''
    html = html.replace('</head>', () => `  ${tags}${robotsTag}${extra}\n  </head>`)
    return html.replace('<div id="root"></div>', () => `<div id="root"></div>${words}`)
  }

  for (const p of PAGES) {
    const url = link(p.path)
    const graph = {
      '@context': 'https://schema.org',
      '@graph': [
        organisation,
        website,
        {
          '@type': p.type,
          '@id': `${url}#page`,
          url,
          name: seo[p.key].title,
          description: seo[p.key].description,
          isPartOf: { '@id': link('/#website') },
          about: { '@id': link('/#organization') },
        },
      ],
    }
    const extra =
      (p.path === '/' ? '<link rel="alternate" type="text/markdown" href="/index.html.md" />\n    ' : '') +
      `<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script>`
    const nav = PAGES.map((x) => `<li><a href="${x.path}">${esc(x.name)}</a></li>`).join('')
    const words = `\n    <noscript><h1>${esc(seo[p.key].title)}</h1>${toHtml(p.body)}<ul>${nav}</ul></noscript>`
    const dir = p.path === '/' ? DIST : join(DIST, p.path.slice(1))
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'index.html'), render(seo[p.key], { url, extra, words }))
  }

  // Real pages that must stay out of search results, and a true 404. Without
  // these every mistyped address answered "200 OK" with the home page, which
  // search engines treat as an error page in disguise.
  for (const [path, key] of [['requests', 'requests'], ['intro-demo', 'introDemo']]) {
    mkdirSync(join(DIST, path), { recursive: true })
    writeFileSync(join(DIST, path, 'index.html'), render(seo[key], {}))
  }
  writeFileSync(join(DIST, '404.html'), render(seo.notFound, {}))
}

console.log(`[seo] wrote robots.txt, sitemap.xml, llms.txt, llms-full.txt, index.html.md, 404.html and ${PAGES.length} pages for ${base}`)
