import { useEffect, useMemo, useRef, useState } from 'react'
import { EmptyState, afterNextPaint } from '@ds'
import type { GuidePageId } from './pageIds'
import { SlidePanel } from './SlidePanel'
import { GUIDE, findPage, findSection } from './content'
import { GuideRenderer, Inline } from './GuideRenderer'
import { Dissection } from './diagrams/Dissection'
import { searchGuide } from './guideSearch'
import type { GuideSectionId, GuideTopicId } from './sectionIds'
import type { GuideBlock, GuideSection, GuideTopic } from './types'
import { useUserGuide, type UserGuideApi } from './userGuideContext'
import './guide.css'

/**
 * The guide itself: half the viewport, modal like the app's other slide-outs.
 * Opens on the surface on screen, and on the sub-view that surface registered —
 * or, from a (?), on the section that (?) names.
 */
export function UserGuidePanel() {
  const guide = useUserGuide()
  /* "Page · Topic" for the header, reported up by the body, which owns what is
     being read. */
  const [label, setLabel] = useState('')
  /* THE SEARCH LIVES IN THE HEADER ROW, beside the close button, so its state lives here
     rather than in the body. Cleared on every open, as a freshly mounted body would. */
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement | null>(null)
  const isOpen = guide?.isOpen ?? false
  const [wasOpen, setWasOpen] = useState(isOpen)
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen)
    if (isOpen) setQuery('')
  }

  /* ESCAPE IN A FILLED SEARCH BOX CLEARS IT, and only then closes the guide. SlidePanel
     answers Escape from a capture listener on the document, which runs before anything
     on the input itself; a capture listener on the WINDOW runs first of all, so this is
     where the box gets its turn. */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const box = searchRef.current
      if (event.key !== 'Escape' || !box || event.target !== box || box.value === '') return
      event.stopPropagation()
      event.preventDefault()
      setQuery('')
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [])

  if (!guide) return null

  return (
    <SlidePanel
      open={guide.isOpen}
      onClose={guide.close}
      title="User Guide"
      desc={label || undefined}
      icon="book-open"
      width="half"
      actions={
        <input
          ref={searchRef}
          type="search"
          className="ug-search"
          aria-label="Search the User Guide"
          placeholder="Search the guide…"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      }
    >
      {/* SlidePanel unmounts its children once the exit has played, so the body is
          fresh on every open while still being on screen as the panel slides out. */}
      <GuideBody guide={guide} onLabel={setLabel} query={query} setQuery={setQuery} />
    </SlidePanel>
  )
}

function topicFor(page: GuidePageId, guide: UserGuideApi): GuideTopicId {
  const p = findPage(page)
  return (p.id === guide.page && p.topics.find(t => t.id === guide.topic)?.id) || p.topics[0].id
}

/* Mounted fresh on every open, so it starts from where the reader is now. */
function GuideBody({
  guide,
  onLabel,
  query,
  setQuery,
}: {
  guide: UserGuideApi
  onLabel: (label: string) => void
  query: string
  setQuery: (query: string) => void
}) {
  const [view, setView] = useState<{ page: GuidePageId; topic: GuideTopicId }>(() => {
    const hit = guide.target && findSection(guide.target.section)
    if (hit) return { page: hit.page.id, topic: hit.topic.id }
    return { page: guide.page, topic: topicFor(guide.page, guide) }
  })
  const [scrollTo, setScrollTo] = useState<{ section: GuideSectionId } | null>(() =>
    guide.target ? { section: guide.target.section } : null,
  )
  /* The deep link already acted on. A new nonce is a new request — even for the same
     section — and it is taken up during render, React's pattern for adjusting state
     to a changed prop, rather than in an effect that would render twice. */
  const [handled, setHandled] = useState<number | null>(guide.target?.nonce ?? null)
  const rootRef = useRef<HTMLDivElement | null>(null)

  const { target } = guide
  if (target && target.nonce !== handled) {
    setHandled(target.nonce)
    goTo(target.section)
  }

  const page = findPage(view.page)
  const topic: GuideTopic = page.topics.find(t => t.id === view.topic) ?? page.topics[0]
  const label = `${page.title} · ${topic.title}`
  useEffect(() => onLabel(label), [label, onLabel])

  const toTop = () => {
    const body = rootRef.current?.closest('.drawer-body')
    if (body) body.scrollTop = 0
  }

  /* NEXT, AT THE FOOT OF THE TOPIC: the page's next topic, else the next page's first
     topic — its first, not the one `topicFor` would remember, because reading on means
     starting that page from the beginning. Nothing after the last topic of the last page. */
  const topicIndex = page.topics.indexOf(topic)
  const nextPage = GUIDE[GUIDE.indexOf(page) + 1]
  const next: { kind: 'section' | 'page'; page: GuidePageId; topic: GuideTopic } | null =
    topicIndex < page.topics.length - 1
      ? { kind: 'section', page: page.id, topic: page.topics[topicIndex + 1] }
      : nextPage
        ? { kind: 'page', page: nextPage.id, topic: nextPage.topics[0] }
        : null

  /* The button that was pressed stays where it was — at the foot of what is now a
     different topic — so focus goes to the new topic's title, where reading resumes.
     A counter rather than a flag, so two presses in a row are two requests. */
  const titleRef = useRef<HTMLHeadingElement | null>(null)
  const [advanced, setAdvanced] = useState(0)
  useEffect(() => {
    if (advanced) titleRef.current?.focus({ preventScroll: true })
  }, [advanced])

  const advance = () => {
    if (!next) return
    setView({ page: next.page, topic: next.topic.id })
    setAdvanced(n => n + 1)
    toTop()
  }

  function goTo(section: GuideSectionId) {
    const hit = findSection(section)
    if (!hit) return
    setQuery('')
    setView({ page: hit.page.id, topic: hit.topic.id })
    /* A fresh object every time, so the scroll effect below re-runs even when the
       section is the one already scrolled to. */
    setScrollTo({ section })
  }

  /* AFTER the paint, and then after one more task. The paint because the heading has
     to exist and be laid out; the task because on the open that brought this body up,
     SlidePanel's own open effect — a parent effect, so it runs after this child's —
     focuses the panel container, and `afterNextPaint` runs synchronously wherever
     motion is off (jsdom, reduced motion). Without the extra task the panel would
     take focus straight back from the heading. */
  useEffect(() => {
    if (!scrollTo) return
    let timer = 0
    const cancel = afterNextPaint(() => {
      timer = window.setTimeout(() => {
        const el = document.getElementById(`ug-${scrollTo.section}`)
        if (!el) return
        el.scrollIntoView?.({ block: 'start' })
        el.focus({ preventScroll: true })
        el.classList.add('ug-flash')
        window.setTimeout(() => el.classList.remove('ug-flash'), 1600)
      }, 0)
    })
    return () => {
      cancel()
      window.clearTimeout(timer)
    }
  }, [scrollTo])

  const hits = useMemo(() => searchGuide(GUIDE, query), [query])
  const searching = query.trim() !== ''

  const renderDiagram = (block: Extract<GuideBlock, { kind: 'diagram' }>) => (
    <>
      <Dissection id={block.diagram} onPinTarget={goTo} />
      {block.caption && (
        <p className="ug-caption">
          <Inline text={block.caption} />
        </p>
      )}
    </>
  )

  return (
    <div className="ug-body" ref={rootRef}>
      {searching ? (
        hits.length === 0 ? (
          <p className="ug-empty">No matches for "{query.trim()}"</p>
        ) : (
          <ul className="ug-results" aria-label="Search results">
            {hits.map(hit => (
              <li key={hit.section}>
                <button type="button" className="ug-result" onClick={() => goTo(hit.section)}>
                  <span className="ug-result-title">{hit.title}</span>
                  <span className="ug-result-path">{hit.path}</span>
                  <span className="ug-result-snippet">{hit.snippet}</span>
                </button>
              </li>
            ))}
          </ul>
        )
      ) : (
        <>
          <nav className="ug-switch" aria-label="Guide pages">
            {GUIDE.map(p => (
              <button
                key={p.id}
                type="button"
                className="ug-switch-item"
                aria-current={p.id === page.id ? 'true' : undefined}
                onClick={() => {
                  setView({ page: p.id, topic: topicFor(p.id, guide) })
                  toTop()
                }}
              >
                {p.title}
              </button>
            ))}
          </nav>

          {page.topics.length > 1 && (
            <nav className="ug-switch ug-switch-topics" aria-label="Topics">
              {page.topics.map(t => (
                <button
                  key={t.id}
                  type="button"
                  className="ug-switch-item"
                  aria-current={t.id === topic.id ? 'true' : undefined}
                  onClick={() => {
                    setView({ page: page.id, topic: t.id })
                    toTop()
                  }}
                >
                  {t.title}
                  {t.status === 'coming' && <span className="ug-tag">Coming</span>}
                </button>
              ))}
            </nav>
          )}

          <article className="ug-topic">
            <h2 className="ug-topic-title" ref={titleRef} tabIndex={-1}>
              {topic.title}
            </h2>
            <p className="ug-topic-summary">{topic.summary}</p>

            {topic.status === 'coming' && (
              <EmptyState icon="book-open" title="Documentation coming">
                {page.summary}
              </EmptyState>
            )}

            <details className="ug-contents">
              <summary>On this page</summary>
              <nav aria-label="On this page">
                <Contents sections={topic.sections} onPick={goTo} />
              </nav>
            </details>

            <GuideRenderer topic={topic} renderDiagram={renderDiagram} />

            {next && (
              <nav className="ug-next-nav" aria-label="Continue reading">
                <button type="button" className="ug-next" onClick={advance}>
                  <span className="ug-next-label">{next.kind === 'section' ? 'Next Section' : 'Next Page'}</span>
                  <span className="ug-next-title">
                    {next.kind === 'page' ? `${findPage(next.page).title} · ` : ''}
                    {next.topic.title}
                  </span>
                </button>
              </nav>
            )}
          </article>
        </>
      )}
    </div>
  )
}

function Contents({ sections, onPick }: { sections: GuideSection[]; onPick: (id: GuideSectionId) => void }) {
  return (
    <ol className="ug-contents-list">
      {sections.map(s => (
        <li key={s.id}>
          <button type="button" className="ug-contents-link" onClick={() => onPick(s.id)}>
            {s.title}
          </button>
          {s.children && <Contents sections={s.children} onPick={onPick} />}
        </li>
      ))}
    </ol>
  )
}
