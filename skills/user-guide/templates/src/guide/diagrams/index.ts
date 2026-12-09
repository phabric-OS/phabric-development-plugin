import type { ComponentType } from 'react'
import type { DiagramId } from './ids'
import type { DiagramSpec } from './types'
import { appFlow } from './appFlow.pins'
import { AppFlow } from './AppFlow'
import { homePage } from './homePage.pins'
import { HomePage } from './HomePage'

/* The registry: every DiagramId maps to its pins (data, `.pins.ts`) and its shapes
   (component, `.tsx`). Split because `.tsx` files export components only. */
export const DIAGRAMS: Record<DiagramId, { spec: DiagramSpec; Shapes: ComponentType }> = {
  appFlow: { spec: appFlow, Shapes: AppFlow },
  homePage: { spec: homePage, Shapes: HomePage },
}
