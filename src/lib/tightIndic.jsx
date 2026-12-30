// -----------------------------------------------------------------------------
// Keep Hindi/Gujarati readable inside letter-spaced labels.
//
// Eyebrows and small caps labels use wide tracking (0.16–0.32em). That looks
// right on English capitals but pulls Devanagari and Gujarati apart — the
// vowel signs and conjuncts separate from their letters ("ह मा रा का य").
// CSS cannot set letter-spacing per script, so this wraps every Indic run in a
// span with the `.indic` class (normal spacing) and leaves the rest as-is.
//
//   <p className="eyebrow">{tightIndic(a.eyebrow)}</p>
// -----------------------------------------------------------------------------

// A run of Devanagari/Gujarati, including the spaces between words, so a phrase
// stays one span. Danda (।॥) is inside the Devanagari block.
const INDIC_RUN = /([ऀ-ॿ઀-૿](?:[ऀ-ॿ઀-૿\s]*[ऀ-ॿ઀-૿])?)/

export function tightIndic(text) {
  if (typeof text !== 'string' || !INDIC_RUN.test(text)) return text
  // split() with a capture group puts each Indic run at an odd index.
  return text.split(INDIC_RUN).map((part, i) =>
    i % 2 ? (
      <span key={i} className="indic">
        {part}
      </span>
    ) : (
      part
    ),
  )
}
