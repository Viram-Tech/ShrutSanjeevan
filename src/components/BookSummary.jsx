// A book's summary. Plain text shows as written. When a paragraph lists its
// contents as "Heading: works. Heading: works." each heading gets its own row,
// and two such paragraphs (English, Gujarati) sit side by side.
const NEXT_ROW = /\.\s+(?=[^.:]{2,40}[^\s.:]:\s)/ // a full stop, then "Heading: "
const ROW = /^([^.:]{2,40}[^\s.:]):\s+(.+)$/s

function parse(paragraph) {
  const parts = paragraph.replace(/\.\s*$/, '').split(NEXT_ROW)
  const rows = parts.map((p) => p.match(ROW)).filter(Boolean)
  if (rows.length < 3 || parts.length - rows.length > 1) return null
  return { intro: ROW.test(parts[0]) ? '' : parts[0], rows: rows.map(([, label, text]) => ({ label, text })) }
}

export default function BookSummary({ text }) {
  if (!text?.trim()) return null
  const paragraphs = text.trim().split(/\n\s*\n/)
  const lists = paragraphs.map(parse)

  if (lists.some((l) => !l)) {
    return (
      <>
        <h3 className="mb-base font-label-md text-label-md uppercase text-on-surface">Summary</h3>
        <p className="whitespace-pre-line font-body-md text-body-md text-text-muted">{text.trim()}</p>
      </>
    )
  }

  return (
    <div className={`grid gap-x-8 gap-y-8 ${lists.length > 1 ? 'lg:grid-cols-2' : ''}`}>
      {lists.map(({ intro, rows }) => (
        <div key={intro + rows[0].label}>
          {intro && <p className="mb-4 font-body-md text-[15px] font-medium leading-6 text-ink">{intro}</p>}
          <dl className="space-y-3.5">
            {rows.map(({ label, text: works }) => (
              <div key={label}>
                <dt className="font-body-md text-xs leading-5 text-oxblood">{label}</dt>
                <dd className="font-body-md text-sm leading-6 text-text-muted">{works}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  )
}
