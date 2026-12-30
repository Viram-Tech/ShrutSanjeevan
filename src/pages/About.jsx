import { useLanguage } from '../context/LanguageContext.jsx'
import Seo from '../components/Seo.jsx'
import StringDivider from '../components/StringDivider.jsx'
import { seo } from '../data/seo.js'
import { worksUnderResearch } from '../data/ourWork.js'
import { tightIndic } from '../lib/tightIndic.jsx'

// Devanagari numerals for the Our work entry numbers, matching the Hindi write-ups.
const deva = (n) => String(n).replace(/\d/g, (d) => '०१२३४५६७८९'[d])

// Big faint words scrolling across the full width, between two hairlines.
// Used as a header band in front of a section.
function WordsBand({ words, repeat = 4 }) {
  return (
    <section className="mb-stack-md ml-[calc(50%-50vw)] mr-[calc(50%-50vw)] w-screen overflow-hidden border-y border-warm py-6 md:py-10">
      <div className="marquee-track" style={{ animationDuration: '90s' }}>
        {[0, 1].map((g) => (
          <div
            key={g}
            aria-hidden={g === 1}
            className="flex shrink-0 items-center gap-8 pr-8 font-headline-xl text-[40px] leading-none text-ink/10 md:text-[64px]"
          >
            {/* repeated enough that one half always exceeds the viewport → seamless */}
            {Array.from({ length: repeat }).flatMap((_, rep) =>
              words.map((w) => (
                <span key={`${rep}-${w}`} className="flex items-center gap-8 whitespace-nowrap">
                  {w}
                  <span aria-hidden="true">·</span>
                </span>
              )),
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

export default function About() {
  const { t } = useLanguage()
  const a = t.about
  const w = t.ourWork

  const visionMission = [
    { ...a.vision, flip: false }, // title left, statement right
    { ...a.mission, flip: true }, // title right, statement left
  ]

  return (
    <>
      <Seo {...seo.about} />
      {/* Hero */}
      <section className="mb-stack-lg">
        <p className="eyebrow mb-4">{tightIndic(a.eyebrow)}</p>
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h1 className="max-w-2xl font-headline-xl text-[38px] leading-[1.05] text-sepia md:text-[56px]">
            {a.title}
          </h1>
          <p className="max-w-sm font-body-lg text-body-lg text-text-muted">{a.lede}</p>
        </div>
      </section>

      {/* Image card */}
      <section className="mb-stack-lg">
        <div className="overflow-hidden rounded-[24px]">
          <video
            src="/images/about-rose-wide.mp4"
            poster="/images/about-rose-wide-poster.jpg"
            autoPlay
            muted
            playsInline
            preload="metadata"
            aria-label="A rose growing from the pages of a glowing book"
            className="h-[240px] w-full object-cover object-center md:h-[420px]"
          />
        </div>
      </section>

      {/* About us — statement + card */}
      <section className="mb-stack-lg grid grid-cols-1 gap-stack-md lg:grid-cols-2 lg:items-start">
        <div>
          <span className="material-symbols-outlined text-4xl text-warm">format_quote</span>
          <p className="mt-2 max-w-lg font-headline-md text-[24px] leading-snug text-ink md:text-[28px]">
            {a.quote}
          </p>
        </div>
        <div className="rounded-[24px] bg-oxblood p-stack-md text-straw">
          <p className="eyebrow mb-4 text-brass">{tightIndic(a.aboutLabel)}</p>
          <p className="mb-4 text-base leading-relaxed text-[#f3e9d6]/85">{a.aboutPara1}</p>
          <p className="text-base leading-relaxed text-[#f3e9d6]/85">{a.aboutPara2}</p>
        </div>
      </section>

      {/* Scrolling words band — leads into Vision & Mission as its header */}
      <WordsBand words={['Our Vision', 'Our Mission', 'Our Story']} />

      {/* Vision & Mission — title on one side, statement on the other */}
      <section className="flex flex-col gap-stack-lg pb-stack-lg md:gap-[9rem]">
        {visionMission.map((v) => (
          <div
            key={v.title}
            className="grid grid-cols-1 gap-stack-md md:grid-cols-2 md:items-center md:gap-x-20"
          >
            {/* Title */}
            <div className={v.flip ? 'md:order-2 md:text-right' : ''}>
              <span className="material-symbols-outlined text-4xl text-warm">format_quote</span>
              <h2 className="mt-1 font-headline-xl text-[40px] leading-none text-sepia md:text-[52px]">
                {v.title}
              </h2>
            </div>
            {/* Statement */}
            <div className={v.flip ? 'md:order-1' : ''}>
              <p className="font-headline-md text-[22px] leading-snug text-ink md:text-[24px]">
                {v.statement}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Our work — granths under research, in the kendra's own Hindi words */}
      <StringDivider className="mb-stack-lg mt-stack-md" />
      <section className="pb-stack-lg">
        <p className="eyebrow mb-4">{tightIndic(w.eyebrow)}</p>
        <div className="mb-stack-sm flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2
            lang="hi"
            className="max-w-2xl font-headline-xl text-[38px] leading-[1.05] text-sepia md:text-[52px]"
          >
            संशोधनाधीन ग्रंथो
          </h2>
          <p className="max-w-sm font-body-lg text-body-lg text-text-muted">{w.lede}</p>
        </div>
        <div className="flex flex-col">
          {worksUnderResearch.map((work, i) => (
            <article
              key={work.title}
              lang="hi"
              className={`grid grid-cols-1 gap-stack-sm border-b border-warm py-stack-md last:border-b-0 md:gap-x-20 md:py-stack-lg ${work.imageRight ? 'md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]' : 'md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'}`}
            >
              {/* Number, title and figures, set over the work's own manuscript
                  picture. The card stretches to the write-up's height, so the
                  picture fills the whole left side and both columns end level. */}
              <div
                className={`relative flex min-h-[320px] flex-col overflow-hidden rounded-[20px] p-6 md:p-8 ${
                  work.imageRight ? 'md:order-2' : ''
                } ${
                  work.image ? `${work.label?.startsWith('top') ? 'justify-start' : 'justify-end'} ${work.label?.endsWith('right') ? 'items-end text-right' : ''} shadow-[0_18px_40px_-18px_rgba(40,22,6,0.55)] ring-1 ring-brass/40` : ''
                }`}
              >
                {work.image && (
                  <>
                    <img
                      src={work.image.src}
                      alt={work.image.alt}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover"
                      style={{ objectPosition: work.image.position || 'center' }}
                    />
                    {/* Darkens toward the lettering's edge (bottom, or top for a top label), so it stays readable */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0"
                      style={{
                        background:
                          `linear-gradient(to ${work.label?.startsWith('top') ? 'bottom' : 'top'}, rgba(28,16,6,0.72) 0%, rgba(28,16,6,0.42) 32%, rgba(28,16,6,0.12) 58%, rgba(28,16,6,0) 75%)`,
                      }}
                    />
                  </>
                )}
                <div
                  className="relative"
                  style={work.image ? { textShadow: '0 1px 2px rgba(20,10,0,0.55), 0 0 22px rgba(20,10,0,0.45)' } : undefined}
                >
                  <p
                    className={`font-headline-xl text-[56px] leading-none md:text-[72px] ${
                      work.image ? 'text-[#e9c77b] drop-shadow' : 'text-brass'
                    }`}
                  >
                    {deva(i + 1)}
                  </p>
                  <h3
                    className={`mt-3 font-headline-xl text-[34px] leading-tight md:text-[44px] ${
                      work.image ? 'text-white drop-shadow' : 'text-sepia'
                    }`}
                  >
                    {work.title}
                  </h3>
                  {work.stats && (
                    <div className={`mt-stack-sm flex flex-wrap gap-gutter ${work.label?.endsWith('right') ? 'justify-end' : ''}`}>
                      {work.stats.map((s) => (
                        <div key={s.label}>
                          <p
                            className={`font-headline-md text-[24px] leading-none ${
                              work.image ? 'text-[#f1d08a]' : 'text-oxblood'
                            }`}
                          >
                            {s.value}
                          </p>
                          <p
                            className={`mt-1 font-label-md text-label-md ${
                              work.image ? 'text-white/80' : 'text-text-muted'
                            }`}
                          >
                            {s.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Write-up */}
              <div className={work.imageRight ? 'md:order-1' : undefined}>
                {work.body.map((para) => (
                  <p
                    key={para.slice(0, 24)}
                    className="mb-4 text-[18px] leading-[1.9] text-ink last:mb-0 md:text-[22px]"
                  >
                    {para}
                  </p>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
