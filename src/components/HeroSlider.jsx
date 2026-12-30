import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext.jsx'

// Photos behind the homepage hero. Alt text is translated (home.heroSlider.alts,
// same order). Up to `lg` the photo is a band across the top with the text below;
// from `lg` it sits on the right with the text to its left, so the lettering
// never crosses a face. `position` keeps the faces in frame.
const SLIDES = [
  { src: '/images/hero/gurudev-portrait.webp', position: 'object-[50%_0%] lg:object-[37%_0%] xl:object-[20%_0%]' },
  { src: '/images/hero/gurudev-award.webp', position: 'object-[62%_20%] xl:object-[40%_30%]' },
  { src: '/images/hero/gurudev-conversation.webp', position: 'object-[50%_0%] lg:object-[40%_0%]' },
  { src: '/images/hero/gurudev-procession.webp', position: 'object-[56%_50%]' },
]
const INTERVAL = 6000

// Where the sharp photo goes; the text takes the rest of the hero.
const PHOTO_BOX =
  'absolute inset-x-0 top-0 h-[calc(min(46vh,75vw)+4.5rem)] lg:left-[25%] lg:h-full xl:left-[18%]'

const MIRRORS = [
  '',
  'origin-top [transform:scaleY(-1)]',
  'origin-bottom [transform:scaleY(-5)] lg:origin-left lg:[transform:scaleX(-2)] xl:[transform:scaleX(-1)]',
  'hidden lg:block origin-top-left lg:[transform:scale(-2,-1)] xl:[transform:scale(-1,-1)]',
]

const roundButton =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e9c77b]'

export default function HeroSlider() {
  const { t } = useLanguage()
  const h = t.home
  const s = h.heroSlider
  const [active, setActive] = useState(0)
  // Visitors who ask for reduced motion start paused; they can still press play.
  const [playing, setPlaying] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  // Keyed on `active` too, so using an arrow restarts the wait.
  useEffect(() => {
    if (!playing) return undefined
    const id = setTimeout(() => setActive((i) => (i + 1) % SLIDES.length), INTERVAL)
    return () => clearTimeout(id)
  }, [playing, active])

  const step = (d) => setActive((i) => (i + d + SLIDES.length) % SLIDES.length)

  return (
    <div className="relative flex w-full flex-1 overflow-hidden bg-[#3a332e]">
      {SLIDES.map((slide, i) => (
        <div
          key={slide.src}
          data-active={i === active}
          aria-hidden={i !== active}
          className={`absolute inset-0 overflow-hidden transition-opacity duration-1000 motion-reduce:transition-none ${
            i === active ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {/* Backdrop: mirrored copies hinged on the photo's edges carry its own
              background on past them — up behind the nav, and under the text
              (downward and stretched on phones, leftward from `lg`). From `lg`
              the strip is narrow, so it is only faintly softened. */}
          <div aria-hidden="true" className="absolute inset-0 scale-110 blur-2xl lg:scale-[1.02] lg:blur-[6px]">
            <div className={PHOTO_BOX}>
              {MIRRORS.map((mirror) => (
                <img
                  key={mirror}
                  src={slide.src}
                  alt=""
                  className={`absolute inset-x-0 bottom-0 h-[calc(100%-4.5rem)] w-full object-cover ${mirror} ${slide.position}`}
                />
              ))}
            </div>
          </div>
          {/* The sharp photo starts below the floating nav, as the heads sit at
              the very top of these pictures, and dissolves into the backdrop. */}
          <div className={PHOTO_BOX}>
            <img
              src={slide.src}
              alt={s.alts[i]}
              fetchPriority={i === 0 ? 'high' : 'low'}
              className={`absolute inset-x-0 bottom-0 h-[calc(100%-4.5rem)] w-full object-cover [mask-image:linear-gradient(to_bottom,transparent,#000_3rem,#000_75%,transparent)] lg:[mask-composite:intersect] lg:[mask-image:linear-gradient(to_bottom,transparent,#000_3rem),linear-gradient(to_right,transparent,#000_8%)] ${slide.position}`}
            />
          </div>
        </div>
      ))}
      {/* Light neutral shading, only so the white lettering stays readable. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/50 via-50% to-transparent to-70% lg:bg-gradient-to-r lg:from-black/55 lg:via-black/40 lg:via-35% lg:to-transparent lg:to-60%"
      />

      <div className="relative z-10 flex w-full flex-col justify-end px-margin-mobile pb-8 pt-[calc(min(42vh,69vw)+4.5rem)] md:px-margin-desktop lg:px-8 lg:pb-9 lg:pt-28 xl:px-16 [text-shadow:0_1px_3px_rgba(0,0,0,0.45)]">
        {/* The visible title is the logo artwork, so this supplies the page's
            <h1> for search engines and screen readers. */}
        <h1 className="sr-only">Shrutsanjivan — {h.heroKicker}</h1>
        {/* The hands emblem is the bottom 600px of logo.png (600x766). The
            wordmark is redrawn from its top 156px: white edge added, and the
            hairline tails on the strokes left off, as they smear at this size. */}
        <div className="mb-5 flex items-center gap-2.5 md:gap-4">
          <div
            aria-hidden="true"
            className="aspect-square w-[68px] shrink-0 bg-[url('/logo.png')] bg-[length:100%_auto] bg-bottom bg-no-repeat md:w-[92px]"
          />
          <div>
            <div
              aria-hidden="true"
              className="-my-[3px] -ml-[7px] aspect-[616/172] w-[183px] bg-[url('/images/hero/wordmark.webp')] bg-contain bg-no-repeat [filter:drop-shadow(0_1px_4px_rgba(0,0,0,0.35))] md:w-[255px]"
            />
          </div>
        </div>
        <p className="max-w-2xl lg:max-w-[26rem] xl:max-w-lg font-headline-md text-[19px] leading-snug text-white md:text-[23px]">{h.heroLead}</p>

        <div className="mt-6 flex items-center gap-3 md:mt-10">
          <Link
            to="/about"
            className="flex h-11 items-center rounded-full bg-oxblood px-6 text-[15px] text-white transition hover:bg-oxblood-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e9c77b]"
          >
            {s.aboutUs}
          </Link>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? s.pause : s.play}
            className={`${roundButton} bg-white text-[#7d1a1a] hover:bg-[#f6ead0]`}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[22px]">{playing ? 'pause' : 'play_arrow'}</span>
          </button>
          {[[-1, s.prev, 'chevron_left'], [1, s.next, 'chevron_right']].map(([d, label, icon]) => (
            <button
              key={icon}
              type="button"
              onClick={() => step(d)}
              aria-label={label}
              className={`${roundButton} border border-white/80 bg-black/35 text-white hover:bg-black/60 ${d < 0 ? 'ml-auto' : ''}`}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[22px]">{icon}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
