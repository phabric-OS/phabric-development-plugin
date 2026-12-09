import { useId } from 'react'
import type { GuideSectionId } from '../sectionIds'
import { DIAGRAMS } from './index'
import type { DiagramId } from './ids'
import { MarkerContext } from './markerContext'

/**
 * A schematic replica of part of the app, with numbered pins and a legend.
 *
 * The SVG is one named image; the LEGEND is the accessible content — an ordered list
 * a screen reader can walk, whose entries link to the section that explains each pin.
 * No width or height on the SVG: CSS makes it fill the panel, so it scales with the
 * half-viewport guide rather than forcing a horizontal scrollbar.
 */
export function Dissection({ id, onPinTarget }: { id: DiagramId; onPinTarget?: (section: GuideSectionId) => void }) {
  const { spec, Shapes } = DIAGRAMS[id]
  const marker = 'ug-arrow-' + useId().replace(/[^\w-]/g, '')
  return (
    <figure className="ug-diagram">
      <svg viewBox={spec.viewBox} role="img" aria-label={spec.title}>
        <defs>
          <marker
            id={marker}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0 0 L10 5 L0 10 z" className="ug-d-arrowhead" />
          </marker>
        </defs>
        <MarkerContext.Provider value={marker}>
          <Shapes />
        </MarkerContext.Provider>
        {spec.pins.map(pin => (
          <g key={pin.n} className="ug-pin">
            {pin.to && <line x1={pin.x} y1={pin.y} x2={pin.to.x} y2={pin.to.y} className="ug-pin-line" />}
            <circle cx={pin.x} cy={pin.y} r={10} />
            <text x={pin.x} y={pin.y + 4} textAnchor="middle">
              {pin.n}
            </text>
          </g>
        ))}
      </svg>
      <figcaption>
        <ol className="ug-legend">
          {spec.pins.map(pin => {
            const body = (
              <>
                {/* Not aria-hidden: the number is what running text cites as "callout N". */}
                <span className="ug-pinref">{pin.n}</span>
                <span>{pin.label}</span>
              </>
            )
            return (
              <li key={pin.n}>
                {pin.target && onPinTarget ? (
                  <button type="button" className="ug-legend-link" onClick={() => onPinTarget(pin.target!)}>
                    {body}
                  </button>
                ) : (
                  <span className="ug-legend-item">{body}</span>
                )}
              </li>
            )
          })}
        </ol>
      </figcaption>
    </figure>
  )
}
