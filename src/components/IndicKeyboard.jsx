import { useState } from 'react'
import { useLanguage } from '../context/LanguageContext.jsx'

// -----------------------------------------------------------------------------
// iPhone-style on-screen keyboard for Hindi (Devanagari) and Gujarati, used by
// the Archive and Library search boxes.
//
// Gujarati is offered because much of the catalogue is in it, and its letters
// look like *different* Devanagari letters: ચ (cha) looks like य, દ (da) like
// ह, બ (ba) like ज. A visitor copying a Gujarati title from a Hindi keyboard
// picks the look-alikes and gets no results. With the Gujarati keys they type
// exactly what they see. The search folds both scripts together (translit.js),
// so either keyboard finds the same records.
//
// Both layouts follow the same order, so switching keeps every key in place.
// -----------------------------------------------------------------------------

const LAYOUTS = {
  hi: {
    name: 'हिन्दी',
    letters: [
      ['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ए', 'ऐ', 'ओ', 'औ'],
      ['क', 'ख', 'ग', 'घ', 'ङ', 'च', 'छ', 'ज', 'झ', 'ञ'],
      ['ट', 'ठ', 'ड', 'ढ', 'ण', 'त', 'थ', 'द', 'ध', 'न'],
      ['प', 'फ', 'ब', 'भ', 'म', 'य', 'र', 'ल', 'व'],
      ['श', 'ष', 'स', 'ह', 'क्ष', 'त्र', 'ज्ञ', 'अं', 'अः'],
    ],
    more: [
      ['ा', 'ि', 'ी', 'ु', 'ू', 'े', 'ै', 'ो', 'ौ'],
      ['ं', 'ः', 'ँ', '्', 'ृ', 'ॉ', 'ॐ', '।'],
      ['१', '२', '३', '४', '५', '६', '७', '८', '९', '०'],
    ],
    lettersKey: 'अ',
    moreKey: '१२३',
  },
  gu: {
    name: 'ગુજરાતી',
    letters: [
      ['અ', 'આ', 'ઇ', 'ઈ', 'ઉ', 'ઊ', 'એ', 'ઐ', 'ઓ', 'ઔ'],
      ['ક', 'ખ', 'ગ', 'ઘ', 'ઙ', 'ચ', 'છ', 'જ', 'ઝ', 'ઞ'],
      ['ટ', 'ઠ', 'ડ', 'ઢ', 'ણ', 'ત', 'થ', 'દ', 'ધ', 'ન'],
      ['પ', 'ફ', 'બ', 'ભ', 'મ', 'ય', 'ર', 'લ', 'વ', 'ળ'],
      ['શ', 'ષ', 'સ', 'હ', 'ક્ષ', 'ત્ર', 'જ્ઞ', 'અં', 'અઃ'],
    ],
    more: [
      ['ા', 'િ', 'ી', 'ુ', 'ૂ', 'ે', 'ૈ', 'ો', 'ૌ'],
      ['ં', 'ઃ', 'ઁ', '્', 'ૃ', 'ૉ', 'ૐ', '।'],
      ['૧', '૨', '૩', '૪', '૫', '૬', '૭', '૮', '૯', '૦'],
    ],
    lettersKey: 'અ',
    moreKey: '૧૨૩',
  },
}

// Writes into the input referenced by `inputRef`, keeping the cursor position
// in sync via `value` / `setValue`. `className` sets the panel background.
// `onSearch`, when given, adds a Search key (like a phone keyboard's return
// key) that the page uses to run its search.
export default function IndicKeyboard({
  inputRef,
  value,
  setValue,
  onClose,
  onSearch,
  className = 'bg-surface-container-high',
}) {
  const { lang, t } = useLanguage()
  // Open in Gujarati for visitors reading the site in Gujarati, else Hindi.
  const [script, setScript] = useState(lang === 'gu' ? 'gu' : 'hi')
  const [kbPage, setKbPage] = useState('letters')
  const layout = LAYOUTS[script]

  const insertChar = (ch) => {
    const el = inputRef.current
    const start = el?.selectionStart ?? value.length
    const end = el?.selectionEnd ?? value.length
    const next = value.slice(0, start) + ch + value.slice(end)
    setValue(next)
    requestAnimationFrame(() => {
      if (!el) return
      el.focus()
      const pos = start + ch.length
      el.setSelectionRange(pos, pos)
    })
  }

  const backspaceChar = () => {
    const el = inputRef.current
    const start = el?.selectionStart ?? value.length
    const end = el?.selectionEnd ?? value.length
    if (start === 0 && end === 0) return
    let next
    let pos
    if (start !== end) {
      next = value.slice(0, start) + value.slice(end)
      pos = start
    } else {
      next = value.slice(0, start - 1) + value.slice(start)
      pos = start - 1
    }
    setValue(next)
    requestAnimationFrame(() => {
      if (!el) return
      el.focus()
      el.setSelectionRange(pos, pos)
    })
  }

  // mousedown + preventDefault keeps focus (and the cursor) in the input.
  const press = (fn) => (e) => {
    e.preventDefault()
    fn()
  }

  return (
    <div className={`mt-3 rounded-2xl p-2 shadow-sm sm:p-2.5 ${className}`}>
      <div className="mb-1.5 flex items-center justify-between px-1">
        {/* Script switch */}
        <div
          role="radiogroup"
          aria-label="Keyboard language"
          className="flex items-center gap-1 rounded-full bg-surface/60 p-0.5"
        >
          {Object.entries(LAYOUTS).map(([key, l]) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={script === key}
              onMouseDown={press(() => setScript(key))}
              className={`indic rounded-full px-3 py-1 font-label-md text-label-md transition-colors ${
                script === key ? 'bg-oxblood text-straw' : 'text-sepia hover:text-oxblood'
              }`}
            >
              {l.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close keyboard"
          className="flex h-7 w-7 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface/60 hover:text-oxblood"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>

      <div className="flex flex-col gap-1.5">
        {layout[kbPage].map((row, r) => (
          <div key={r} className="flex justify-center gap-1.5">
            {row.map((ch) => (
              <button
                key={ch}
                type="button"
                onMouseDown={press(() => insertChar(ch))}
                className="flex h-10 flex-1 items-center justify-center rounded-md bg-surface text-[19px] leading-none text-ink shadow-[0_1px_1px_rgba(47,36,24,0.28)] transition-colors active:bg-cream-surface sm:h-11"
              >
                {ch}
              </button>
            ))}
          </div>
        ))}

        {/* Bottom row: page toggle · space · backspace · search */}
        <div className="flex gap-1.5">
          <button
            type="button"
            onMouseDown={press(() => setKbPage((p) => (p === 'letters' ? 'more' : 'letters')))}
            className="flex h-10 w-16 items-center justify-center rounded-md bg-black/5 font-label-md text-sm text-ink shadow-[0_1px_1px_rgba(47,36,24,0.2)] transition-colors active:bg-black/10 sm:h-11"
          >
            {kbPage === 'letters' ? layout.moreKey : layout.lettersKey}
          </button>
          <button
            type="button"
            onMouseDown={press(() => insertChar(' '))}
            className="h-10 flex-1 rounded-md bg-surface font-label-md text-label-md text-text-muted shadow-[0_1px_1px_rgba(47,36,24,0.28)] transition-colors active:bg-cream-surface sm:h-11"
          >
            Space
          </button>
          <button
            type="button"
            onMouseDown={press(backspaceChar)}
            aria-label="Backspace"
            className="flex h-10 w-16 items-center justify-center rounded-md bg-black/5 text-ink shadow-[0_1px_1px_rgba(47,36,24,0.2)] transition-colors active:bg-black/10 sm:h-11"
          >
            <span className="material-symbols-outlined text-[20px]">backspace</span>
          </button>
          {onSearch && (
            <button
              type="button"
              onMouseDown={press(onSearch)}
              aria-label={t.nav.search}
              className="flex h-10 items-center justify-center gap-1 rounded-md bg-oxblood px-3 font-label-md text-label-md text-straw shadow-[0_1px_1px_rgba(47,36,24,0.28)] transition-opacity active:opacity-85 sm:h-11 sm:px-4"
            >
              <span className="material-symbols-outlined text-[20px]">search</span>
              <span className="indic hidden sm:inline">{t.nav.search}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
