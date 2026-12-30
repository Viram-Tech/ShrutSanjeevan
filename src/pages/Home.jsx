import { Link } from 'react-router-dom'
import CountUp from '../components/CountUp.jsx'
import HeroSlider from '../components/HeroSlider.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import Seo from '../components/Seo.jsx'
import { seo } from '../data/seo.js'
import { tightIndic } from '../lib/tightIndic.jsx'

const heroStats = [
  { to: 80000, from: 79000 },
  { to: 25 },
  { to: 4 },
  { to: 8 },
]

// Portraits are static; the text (name, title, bio, facts) is translated.
// The Gurudevs are cut out of their studio backdrops so they can stand in a
// sandstone arch that matches the site. `fit` sizes/places each figure inside
// the arch (both are centred today; adjust here if a portrait is replaced).
const gurudevImages = [
  { src: '/images/gurudev-rajendrasuri-cutout.webp', fit: { width: '100%', left: '0%' } },
  { src: '/images/gurudev-ratnasundarsuri-bust.webp', fit: { width: '100%', left: '0%' } },
]

// Partner list. Logos are supplied on transparent backgrounds so the marquee
// band can stay white.
const partners = [
  { name: 'Shrut Sangam', logo: '/images/partners/shrut-sangam.webp' },
  { name: 'Shrut Satkar', logo: '/images/partners/shrut-satkar.webp' },
  { name: 'Aho! Shrutgyanam', logo: '/images/partners/aho-shrutgyanam.webp' },
]

// Only three logos, so each marquee group repeats them enough times to cover a
// wide viewport - otherwise the -50% scroll shows a gap between the two groups.
const MARQUEE_REPEATS = 4

// Native digits for the step numbers, matching the language being read.
const DIGITS = { hi: '०१२३४५६७८९', gu: '૦૧૨૩૪૫૬૭૮૯' }
const localDigits = (n, lang) => (DIGITS[lang] ? String(n).replace(/\d/g, (d) => DIGITS[lang][d]) : String(n))

// "How it works" steps: numbered, always visible (no hover needed, so phones
// see them too), joined by a thin rule like entries in a register.
function StepList({ items, lang }) {
  return (
    <ol className="mt-auto">
      {items.map((it, i) => (
        <li key={it.title} className="relative grid grid-cols-[2.25rem_1fr] gap-x-4 pb-7 last:pb-0">
          {i < items.length - 1 && (
            <span aria-hidden="true" className="absolute bottom-0 left-[1.125rem] top-10 w-px bg-brass/40" />
          )}
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-oxblood/40 bg-parchment font-headline-md text-[17px] leading-none text-oxblood">
            {localDigits(i + 1, lang)}
          </span>
          <div className="pt-1">
            <h3 className="text-[17px] font-normal leading-snug text-ink">{it.title}</h3>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-text-muted">{it.text}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

function FeatureSection({ icon, eyebrow, title, intro, items, lang, image, reverse, card, cardAlign = 'center' }) {
  // Bleed the whole panel out to its side's viewport edge (removes the dark
  // gutter left by the centered container); the card stays centered within it.
  const bleed =
    cardAlign === 'left'
      ? 'lg:ml-[calc(50%-50vw+3.5rem)]'
      : cardAlign === 'right'
        ? 'lg:mr-[calc(50%-50vw+3.5rem)]'
        : ''
  return (
    <section className="w-full border-y border-warm bg-[#faf7f1] dark:bg-straw">
      <div
        className={`mx-auto flex w-full max-w-container-max flex-col lg:min-h-[560px] lg:flex-row lg:gap-10 ${
          reverse ? 'lg:flex-row-reverse' : ''
        }`}
      >
        {/* Text side */}
        <div className="flex w-full flex-col justify-between px-margin-mobile py-10 lg:w-2/5">
          <div>
            {eyebrow && <p className="eyebrow mb-4">{tightIndic(eyebrow)}</p>}
            <div className="mb-5 flex items-center gap-3">
              <span className="material-symbols-outlined text-2xl text-oxblood">{icon}</span>
              <h2 className="font-headline-lg text-headline-lg text-sepia">{title}</h2>
            </div>
            <p className="mb-8 max-w-md text-sm leading-relaxed text-text-muted">{intro}</p>
          </div>
          <StepList items={items} lang={lang} />
        </div>

        {/* Visual side — square panel; the texture fills right into the corners */}
        <div className={`group relative flex w-full items-center justify-center overflow-hidden p-5 lg:flex-1 ${bleed}`}>
          <img
            src={image}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-[0.45] transition-transform duration-1000 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white/45 to-white/15" />
          {card}
        </div>
      </div>
    </section>
  )
}

// Small brass lotus — the closing flourish used above the footer.
function LotusMark({ className = '' }) {
  return (
    <svg
      viewBox="0 0 64 32"
      aria-hidden="true"
      className={`text-brass ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* centre petal */}
      <path d="M32 4c-4.5 5-6 10-6 14.5S28.5 27 32 28c3.5-1 6-5 6-9.5S36.5 9 32 4Z" />
      {/* side petals */}
      <path d="M28.5 26c-5.5-.5-10-3.5-12.5-9 4.8-.4 8.7 1 11.3 4" />
      <path d="M35.5 26c5.5-.5 10-3.5 12.5-9-4.8-.4-8.7 1-11.3 4" />
      {/* outer petals */}
      <path d="M24 27c-6 .3-11.5-1.6-15-5.6 4.5-1.4 9 -.8 12.5 1.6" />
      <path d="M40 27c6 .3 11.5-1.6 15-5.6-4.5-1.4-9-.8-12.5 1.6" />
      {/* water line */}
      <path d="M18 29.5h28" opacity=".6" />
    </svg>
  )
}

export default function Home() {
  const { t, lang } = useLanguage()
  const h = t.home
  return (
    <>
      <Seo {...seo.home} />
      {/* Hero — photo slideshow with the logo, lead text and controls over it. */}
      {/* First fold — hero grows to fill; the logo loop sits flush at the
          bottom of the viewport (no scroll needed to see it end). */}
      {/* The negative margin cancels Layout's top padding so the photos run up
          behind the floating nav. */}
      <div className="-mt-[5rem] flex min-h-screen flex-col">
      <section className="flex w-full flex-1 flex-col">
        <HeroSlider />
      </section>


      {/* Partner marquee - the "logo loop" keeps its white band in both themes
          (partner logos are supplied on transparent backgrounds). */}
      <section className="keep-light w-full overflow-hidden border-y border-[#e7dcc7] bg-white py-7">
        <div className="marquee-track">
          {/* Two identical groups; the track slides by exactly one group (-50%)
              and restarts, so the loop is seamless. Each logo sits in a fixed
              size slot and loads eagerly — a lazy image has no width until it
              arrives, which changed the track's length mid-scroll and broke
              the loop. */}
          {[0, 1].map((g) => (
            <div key={g} className="flex items-center gap-56 pr-56" aria-hidden={g === 1 || undefined}>
              {Array.from({ length: MARQUEE_REPEATS }).flatMap((_, r) =>
                partners.map((p) => (
                  <div key={`${p.name}-${r}`} className="flex h-14 w-44 shrink-0 items-center justify-center">
                    <img
                      src={p.logo}
                      alt={g === 0 && r === 0 ? p.name : ''}
                      decoding="async"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                )),
              )}
            </div>
          ))}
        </div>
      </section>
      </div>

      {/* Blessings of the Gurudevs — right after the first fold, side by side */}
      <section className="w-full bg-[#faf7f1] py-20 lg:py-28 dark:bg-straw">
        <div className="mx-auto w-full max-w-container-max px-margin-mobile">
          <div className="mb-12 text-center lg:mb-16">
            <p className="eyebrow mb-3">{tightIndic(h.reverence)}</p>
            <h2 className="font-headline-xl text-[34px] leading-tight text-sepia md:text-[46px]">
              {h.gurudevsTitle}
            </h2>
          </div>
          {/* The two columns share one set of rows (CSS subgrid), so portrait,
              title, name, bio and facts line up across both sides even when
              their text wraps to different lengths. */}
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-x-10 gap-y-16 md:grid-cols-2 md:gap-y-0 lg:gap-x-16">
            {h.gurudevs.map((g, i) => (
              <article
                key={g.name}
                className="grid grid-rows-[auto_auto_auto_auto_auto] justify-items-center text-center md:row-span-5 md:grid-rows-subgrid"
              >
                {/* Portrait — sandstone arch with a brass outline */}
                <div className="relative w-full max-w-[340px] lg:max-w-[420px]">
                  <div
                    aria-hidden="true"
                    className="absolute -inset-3 rounded-t-full border border-brass/50"
                  />
                  <div
                    className="relative aspect-[4/4.7] w-full overflow-hidden rounded-t-full border border-brass/70 shadow-[0_18px_40px_rgba(92,64,30,0.18)]"
                    style={{
                      background:
                        'radial-gradient(70% 55% at 50% 32%, #fbf1dc 0%, rgba(251,241,220,0) 70%), linear-gradient(180deg, #ecd9b4 0%, #d9bb86 100%)',
                    }}
                  >
                    <img
                      src={gurudevImages[i].src}
                      alt={g.name}
                      className="absolute bottom-0 max-w-none"
                      style={gurudevImages[i].fit}
                    />
                  </div>
                </div>
                <p className="eyebrow eyebrow-tight mb-2 mt-10 self-end break-words text-brass">{tightIndic(g.title)}</p>
                <h3 className="font-headline-lg text-[26px] leading-snug text-sepia break-words md:text-[30px]">
                  {g.name}
                </h3>
                <p className="mt-4 max-w-md self-start text-sm leading-relaxed text-text-muted">{g.bio}</p>
                {g.facts.length > 0 ? (
                  <div className="mt-6 flex w-full max-w-[540px] flex-wrap justify-center gap-x-8 gap-y-3 self-start border-t border-warm pt-5">
                    {g.facts.map((f) => (
                      <div key={f.label}>
                        <p className="font-headline-md text-[20px] leading-none text-oxblood">{f.value}</p>
                        <p className="mt-1 font-label-md text-label-md text-text-muted">{f.label}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  // Same hairline and height as the facts row opposite, closed with
                  // the binding-hole dots, so both columns finish level.
                  <div className="mt-6 hidden h-[52px] w-full max-w-[540px] self-start items-center justify-center gap-2 border-t border-warm pt-5 md:flex">
                    <span className="hole" />
                    <span className="hole" />
                    <span className="hole" />
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Feature 1 — Search & request */}
      <FeatureSection
        icon="travel_explore"
        eyebrow={h.search.eyebrow}
        title={h.search.title}
        intro={h.search.intro}
        items={h.search.steps}
        lang={lang}
        image="/images/manuscript-texture.png"
        cardAlign="right"
        card={
          <div className="relative z-10 mx-4 w-full max-w-md overflow-hidden rounded-2xl border border-warm bg-surface/95 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-warm p-4">
              <span className="font-label-md text-label-md text-sepia">{h.search.requestList}</span>
              <span className="material-symbols-outlined text-oxblood">menu_book</span>
            </div>
            <div className="divide-y divide-warm">
              {['Tattvartha Sutra', 'Kalpa Sutra', 'Yogashastra'].map((t) => (
                <div key={t} className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-sm font-normal text-ink">{t}</p>
                    <p className="text-xs text-text-muted">Koba Gyanmandir</p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Toggle ${t}`}
                    className="text-olive transition-colors hover:text-oxblood"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>check_circle</span>
                  </button>
                </div>
              ))}
            </div>
            <div className="p-4">
              <Link
                to="/search"
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-oxblood py-2.5 font-label-md text-label-md text-straw transition-colors hover:bg-maroon-dark"
              >
                <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>chat</span>
                {h.search.requestWhatsApp}
              </Link>
            </div>
          </div>
        }
      />

      {/* Collection stats — between the two feature sections */}
      <section className="mx-auto w-full max-w-container-max px-margin-mobile py-24 lg:py-32">
        <p className="eyebrow mb-3">{tightIndic(h.byNumbers)}</p>
        <h2 className="mb-stack-md font-headline-lg text-headline-lg text-sepia">{h.digitalCollection}</h2>
        <div className="grid grid-cols-2 gap-gutter lg:grid-cols-4">
          {heroStats.map((s, i) => (
            <div key={i} className="border-t border-oxblood/70 pt-5">
              <CountUp
                to={s.to}
                from={s.from ?? 0}
                separator=","
                duration={1.4}
                ease="linear"
                className="block font-headline-xl text-[40px] leading-none text-ink"
              />
              <p className="mt-2 font-label-md text-label-md text-text-muted">{h.stats[i]}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Feature 2 — Read online (swapped) */}
      <FeatureSection
        reverse
        icon="auto_stories"
        eyebrow={h.read.eyebrow}
        title={h.read.title}
        intro={h.read.intro}
        items={h.read.steps}
        lang={lang}
        image="/images/manuscript-texture-2.jpg"
        cardAlign="left"
        card={
          <div className="relative z-10 mx-4 w-full max-w-md overflow-hidden rounded-2xl border border-warm bg-surface/95 shadow-2xl backdrop-blur-xl">
            <div
              className="relative flex h-56 flex-col items-center justify-center border-b border-warm px-6 pb-7 text-center"
              style={{ background: 'linear-gradient(150deg,#22323b,#2f4a54 55%,#1c2b31)' }}
            >
              <div className="pointer-events-none absolute inset-3 rounded-sm border" style={{ borderColor: '#cfa15a55' }} />
              <span className="mb-2 text-lg leading-none" style={{ color: '#cfa15a' }}>॥</span>
              <p className="font-headline-md text-[20px] leading-tight" style={{ color: '#eef3f1' }}>Tattvartha Sutra</p>
              <span className="my-2.5 block h-px w-8" style={{ background: '#cfa15a' }} />
              <p className="text-[10px] uppercase tracking-[0.16em]" style={{ color: '#eef3f1', opacity: 0.75 }}>Umaswati</p>
              <span
                className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[9px] uppercase tracking-[0.18em]"
                style={{ color: '#eef3f1', opacity: 0.6 }}
              >
                Sanskrit · 412 pp
              </span>
            </div>
            <div className="p-5">
              <div className="flex gap-2">
                <Link
                  to="/library"
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-oxblood py-2 font-label-md text-label-md text-straw transition-colors hover:bg-maroon-dark"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>auto_stories</span>
                  {h.read.readBtn}
                </Link>
              </div>
            </div>
          </div>
        }
      />


      {/* Closing ornament before the footer: hairlines that fade in from the
          edges toward a small brass lotus, like the flourish that closes a
          manuscript chapter. */}
      <div aria-hidden="true" className="mx-auto flex w-full max-w-3xl items-center gap-5 px-margin-mobile py-16 lg:py-24">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent via-brass/40 to-brass/70" />
        <LotusMark className="h-7 w-14 shrink-0" />
        <span className="h-px flex-1 bg-gradient-to-l from-transparent via-brass/40 to-brass/70" />
      </div>
    </>
  )
}
