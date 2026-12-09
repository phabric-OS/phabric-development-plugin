import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import type { GuidePageId } from './pageIds'
import type { GuideSectionId, GuideTopicId } from './sectionIds'
import { UserGuideContext, type GuideTarget, type UserGuideApi } from './userGuideContext'

export function UserGuideProvider({
  page,
  initialOpen = false,
  initialTopic,
  children,
}: {
  page: GuidePageId
  /** For the contrast dump, which needs the guide already open. */
  initialOpen?: boolean
  initialTopic?: GuideTopicId
  children: ReactNode
}) {
  const [isOpen, setOpen] = useState(initialOpen)
  const [topic, setTopic] = useState<GuideTopicId | undefined>(initialTopic)
  const [target, setTarget] = useState<GuideTarget | null>(null)
  const nonce = useRef(0)

  /* A plain open clears any earlier target, so the topbar button never replays a
     deep link a (?) made before. */
  const open = useCallback((section?: GuideSectionId) => {
    setOpen(true)
    if (section) {
      nonce.current += 1
      setTarget({ section, nonce: nonce.current })
    } else {
      setTarget(null)
    }
  }, [])
  const close = useCallback(() => {
    setOpen(false)
    setTarget(null)
  }, [])

  const api = useMemo<UserGuideApi>(
    () => ({ isOpen, page, topic, target, open, close, setTopic }),
    [isOpen, page, topic, target, open, close],
  )

  return <UserGuideContext.Provider value={api}>{children}</UserGuideContext.Provider>
}
