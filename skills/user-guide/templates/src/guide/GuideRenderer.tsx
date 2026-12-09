import type { ReactNode } from 'react'
import { parseInline } from './inline'
import type { GuideSectionId } from './sectionIds'
import type { GuideBlock, GuideSection, GuideTopic } from './types'

/** Inline markup → nodes: UI labels as chips, pin references as numbered badges. */
export function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((tok, i) => {
        switch (tok.t) {
          case 'text':
            return tok.v
          case 'ui':
            return (
              <span key={i} className="ug-ui">
                {tok.v}
              </span>
            )
          case 'pin':
            return (
              /* The badge is drawn; a screen reader hears "callout 4" instead, which the
                 legend's own numbers then answer. */
              <span key={i} className="ug-pinref">
                <span aria-hidden="true">{tok.n}</span>
                <span className="ug-sr">callout {tok.n}</span>
              </span>
            )
          case 'strong':
            return <strong key={i}>{tok.v}</strong>
        }
      })}
    </>
  )
}

function Block({
  block,
  renderDiagram,
}: {
  block: GuideBlock
  renderDiagram: (block: Extract<GuideBlock, { kind: 'diagram' }>) => ReactNode
}) {
  switch (block.kind) {
    case 'p':
      return (
        <p className="ug-p">
          <Inline text={block.text} />
        </p>
      )
    case 'steps':
      return (
        <ol className="ug-steps">
          {block.items.map((item, i) => (
            <li key={i}>
              <Inline text={item} />
            </li>
          ))}
        </ol>
      )
    case 'diagram':
      return <>{renderDiagram(block)}</>
    case 'note':
      return (
        <aside className={`ug-note ug-note-${block.tone}`}>
          {block.title && <p className="ug-note-title">{block.title}</p>}
          <p className="ug-note-text">
            <Inline text={block.text} />
          </p>
        </aside>
      )
    case 'table':
      return (
        <div className="ug-table-wrap">
          <table className="ug-table">
            <thead>
              <tr>
                {block.head.map((h, i) => (
                  <th key={i} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td key={c}>
                      <Inline text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'terms':
      return (
        <dl className="ug-terms">
          {block.items.map((item, i) => (
            <div key={i} className="ug-term">
              <dt>{item.term}</dt>
              <dd>
                <Inline text={item.text} />
              </dd>
            </div>
          ))}
        </dl>
      )
  }
}

function Section({
  section,
  depth,
  renderDiagram,
}: {
  section: GuideSection
  depth: number
  renderDiagram: (block: Extract<GuideBlock, { kind: 'diagram' }>) => ReactNode
}) {
  const Heading = depth === 0 ? 'h3' : 'h4'
  return (
    <section className={`ug-section ug-depth-${depth}`}>
      <Heading id={headingId(section.id)} tabIndex={-1} className="ug-heading">
        {section.title}
      </Heading>
      {section.blocks.map((block, i) => (
        <Block key={i} block={block} renderDiagram={renderDiagram} />
      ))}
      {section.children?.map(child => (
        <Section key={child.id} section={child} depth={depth + 1} renderDiagram={renderDiagram} />
      ))}
    </section>
  )
}

/* Kept as a local function rather than exported: `.tsx` files export components only.
   `UserGuidePanel` builds the same id with the same template. */
const headingId = (id: GuideSectionId) => `ug-${id}`

/** A topic's sections. Each heading gets id `ug-<section id>` — the deep-link address. */
export function GuideRenderer({
  topic,
  renderDiagram,
}: {
  topic: GuideTopic
  renderDiagram: (block: Extract<GuideBlock, { kind: 'diagram' }>) => ReactNode
}) {
  return (
    <>
      {topic.sections.map(section => (
        <Section key={section.id} section={section} depth={0} renderDiagram={renderDiagram} />
      ))}
    </>
  )
}
