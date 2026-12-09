/* ============================================================================
   The schematic replicas' vocabulary. A diagram is a drawing of the app made from
   these few pieces — boxes, words, buttons, chips, inputs, arrows — so every
   picture reads in the same hand and every colour comes from a guide.css class
   (and therefore from a design-system token, in both themes).
   ============================================================================ */
import { useContext, type ReactNode } from 'react'
import { MarkerContext } from './markerContext'

type Tone = 'surface' | 'sunken' | 'accent' | 'brand' | 'scrim'

export function Box({
  x,
  y,
  w,
  h,
  tone = 'surface',
  r = 6,
}: {
  x: number
  y: number
  w: number
  h: number
  tone?: Tone
  r?: number
}) {
  return <rect x={x} y={y} width={w} height={h} rx={r} className={`ug-d-${tone}`} />
}

export function Text({
  x,
  y,
  children,
  size = 11,
  weight,
  tone = 'text',
  anchor,
  caps,
}: {
  x: number
  y: number
  children: ReactNode
  size?: number
  weight?: 'bold' | 'semibold'
  /** `muted` is for surface grounds only; `onBrand` / `onAccent` for those boxes. */
  tone?: 'text' | 'muted' | 'onBrand' | 'onAccent' | 'warning'
  anchor?: 'middle' | 'end'
  caps?: boolean
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      textAnchor={anchor}
      className={
        `ug-d-t ug-d-t-${tone}` +
        (weight ? ` ug-d-t-${weight}` : '') +
        (caps ? ' ug-d-t-caps' : '')
      }
    >
      {children}
    </text>
  )
}

/** A line of text too unimportant to spell out. */
export function Bar({ x, y, w }: { x: number; y: number; w: number }) {
  return <rect x={x} y={y - 3} width={w} height={6} rx={3} className="ug-d-bar" />
}

export function Btn({
  x,
  y,
  w,
  label,
  primary,
  h = 26,
}: {
  x: number
  y: number
  w: number
  label: string
  primary?: boolean
  h?: number
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={5} className={primary ? 'ug-d-brand' : 'ug-d-button'} />
      <Text x={x + w / 2} y={y + h / 2 + 4} anchor="middle" tone={primary ? 'onBrand' : 'text'} weight="semibold">
        {label}
      </Text>
    </g>
  )
}

/** A status badge. `amber` is DRAFT OPEN / DUPLICATE. */
export function Chip({ x, y, w, label, amber }: { x: number; y: number; w: number; label: string; amber?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={16} rx={8} className={amber ? 'ug-d-amber' : 'ug-d-sunken'} />
      <Text x={x + w / 2} y={y + 11.5} size={9} anchor="middle" weight="bold" tone={amber ? 'warning' : 'text'}>
        {label}
      </Text>
    </g>
  )
}

/** A text box or picker. A trailing ▾ makes it a select. */
export function Input({ x, y, w, text, h = 26 }: { x: number; y: number; w: number; text: string; h?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={5} className="ug-d-input" />
      <Text x={x + 8} y={y + h / 2 + 4}>
        {text}
      </Text>
    </g>
  )
}

export function Arrow({ d }: { d: string }) {
  const marker = useContext(MarkerContext)
  return <path d={d} className="ug-d-arrow" markerEnd={`url(#${marker})`} />
}

export function Line({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} className="ug-d-rule" />
}
