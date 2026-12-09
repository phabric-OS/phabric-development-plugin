import { Button } from '@ds'
import { useUserGuide } from './userGuideContext'
import './guide.css'

/** The topbar's way into the guide. Nothing without a provider — see `userGuideContext.ts`. */
export function UserGuideButton() {
  const guide = useUserGuide()
  if (!guide) return null
  return (
    /* The placement lives on a wrapper, NOT on the Button: the design system's Button
       spreads its props after its own `className`, so a className passed to it
       REPLACES `btn btn-secondary` and leaves a bare browser button. */
    <div className="ug-topbar-action">
      <Button
        variant="secondary"
        icon="book-open"
        aria-haspopup="dialog"
        aria-expanded={guide.isOpen}
        onClick={() => guide.open()}
      >
        User Guide
      </Button>
    </div>
  )
}
