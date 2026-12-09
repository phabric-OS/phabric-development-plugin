import { createContext, useContext, useEffect } from 'react'
import type { GuidePageId } from './pageIds'
import type { GuideSectionId, GuideTopicId } from './sectionIds'

/* ============================================================================
   The User Guide's shared state, provided once by AppShell.

   OUTSIDE THE SHELL THERE IS NO PROVIDER, and every consumer then does nothing:
   most surface tests, and isolated fixtures, mount a surface or the
   Topbar alone, and a (?) or a topic registration must not throw there. Same
   arrangement as any other optional shell context.
   ============================================================================ */

/** A deep-link request. `nonce` makes a repeat of the same section a new request. */
export interface GuideTarget {
  section: GuideSectionId
  nonce: number
}

export interface UserGuideApi {
  isOpen: boolean
  /** The surface on screen. */
  page: GuidePageId
  /** The sub-view a surface registered through `useGuideLocation`, if any. */
  topic: GuideTopicId | undefined
  /** The section the last `open(section)` asked for; cleared by `close()` and by a plain `open()`. */
  target: GuideTarget | null
  open(section?: GuideSectionId): void
  close(): void
  setTopic(topic: GuideTopicId | undefined): void
}

export const UserGuideContext = createContext<UserGuideApi | null>(null)

export function useUserGuide(): UserGuideApi | null {
  return useContext(UserGuideContext)
}

/**
 * Tell the guide which topic the surface is showing, so it opens there. Cleared on
 * unmount, so leaving the surface never leaves a stale topic behind.
 */
export function useGuideLocation(topic: GuideTopicId): void {
  const setTopic = useContext(UserGuideContext)?.setTopic
  useEffect(() => {
    if (!setTopic) return
    setTopic(topic)
    return () => setTopic(undefined)
  }, [setTopic, topic])
}
