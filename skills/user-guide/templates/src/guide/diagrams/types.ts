import type { GuideSectionId } from '../sectionIds'
import type { DiagramId } from './ids'

export interface DiagramPin {
  /** 1..N, in reading order — the number the text cites as `((n))`. */
  n: number
  /** Where the numbered badge sits, in viewBox units. */
  x: number
  y: number
  /** What the pin points at, as the legend reads it. */
  label: string
  /** The section that explains it; makes the legend entry a link. */
  target?: GuideSectionId
  /** The end of a leader line from the badge, when the badge sits off the element. */
  to?: { x: number; y: number }
}

export interface DiagramSpec {
  id: DiagramId
  /** The picture's accessible name. */
  title: string
  viewBox: string
  pins: DiagramPin[]
}
