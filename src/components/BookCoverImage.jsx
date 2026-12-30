import { useEffect, useState } from 'react'
import { coverLink } from '../lib/pageSource.js'

// The book's first page, laid over the drawn jacket. Until it arrives, or if
// the book has no page images, the drawn jacket underneath stays visible.
export default function BookCoverImage({ book }) {
  const pageSet = book.pageSet || book.chapters?.find((ch) => ch.pageSet)?.pageSet
  const [cover, setCover] = useState(null) // { pageSet, link }
  const [shown, setShown] = useState(null) // link that has finished loading

  useEffect(() => {
    if (!pageSet) return undefined
    let live = true
    coverLink(pageSet).then(
      (link) => live && setCover({ pageSet, link }),
      () => {}, // keep the drawn jacket
    )
    return () => {
      live = false
    }
  }, [pageSet])

  if (!pageSet || cover?.pageSet !== pageSet) return null
  const src = (width) => `${cover.link}?w=${width}&fit=max&fm=webp&q=80`

  return (
    <img
      src={src(600)}
      srcSet={[300, 600, 900].map((n) => `${src(n)} ${n}w`).join(', ')}
      sizes="(min-width: 1024px) 280px, (min-width: 640px) 33vw, 50vw"
      alt=""
      draggable={false}
      onContextMenu={(e) => e.preventDefault()}
      onLoad={() => setShown(cover.link)}
      className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
        shown === cover.link ? 'opacity-100' : 'opacity-0'
      }`}
    />
  )
}
