/* ============================================================================
   The pages the guide documents — one per top-level surface/route of the app,
   in the app's own navigation order. REPLACE the example ids with the app's.

   If the app already has a route-id union (e.g. `SurfaceId` in `routes.ts`),
   re-export it instead of restating it:

     export type { SurfaceId as GuidePageId } from '../routes'
   ============================================================================ */
export type GuidePageId = 'home' | 'settings'
