import type { DiagramSpec } from './types'

/* Pin coordinates in viewBox units. Badges sit ON or just outside the element
   (never covering its label); `to` draws a dashed leader when the badge sits off it.
   Number in reading order: top → bottom, left → right. */
export const homePage: DiagramSpec = {
  id: 'homePage',
  title: 'The Records page, top to bottom',
  viewBox: '0 0 640 260',
  pins: [
    { n: 1, x: 22, y: 30, label: 'View tabs', target: 'home.views', to: { x: 38, y: 30 } },
    { n: 2, x: 330, y: 77, label: 'Search', target: 'rec.toolbar' },
    { n: 3, x: 474, y: 77, label: 'New record', target: 'rec.tasks' },
    { n: 4, x: 22, y: 166, label: 'Record rows — click to open', to: { x: 52, y: 166 } },
  ],
}
