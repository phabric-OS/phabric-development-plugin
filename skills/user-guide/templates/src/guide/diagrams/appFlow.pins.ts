import type { DiagramSpec } from './types'

export const appFlow: DiagramSpec = {
  id: 'appFlow',
  title: 'A request flows from Home, through review, to published',
  viewBox: '0 0 640 160',
  pins: [
    { n: 1, x: 190, y: 40, label: 'Home — create the request', target: 'home.where-it-fits' },
    { n: 2, x: 405, y: 40, label: 'Review — checked, drafts included' },
    { n: 3, x: 620, y: 40, label: 'Published — live for everyone' },
  ],
}
