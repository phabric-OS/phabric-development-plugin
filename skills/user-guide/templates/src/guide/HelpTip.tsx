import { Icon } from '@ds'
import { findSection } from './content'
import type { GuideSectionId } from './sectionIds'
import { useUserGuide } from './userGuideContext'
import './guide.css'

/**
 * The (?) beside a heading: opens the User Guide at the section that explains it.
 *
 * ALWAYS A SIBLING OF THE HEADING, NEVER INSIDE IT. Inside an h2/h3 its "Help: …" name
 * would become part of the heading's accessible name — and several of these headings
 * name a control through `aria-labelledby`, which would rename the control too.
 */
export function HelpTip({ section }: { section: GuideSectionId }) {
  const guide = useUserGuide()
  if (!guide) return null
  const title = findSection(section)?.section.title ?? 'User Guide'
  return (
    <button
      type="button"
      className="ug-help"
      aria-label={`Help: ${title}`}
      title={`Help: ${title}`}
      onClick={() => guide.open(section)}
    >
      <Icon name="circle-help" size={16} />
    </button>
  )
}
