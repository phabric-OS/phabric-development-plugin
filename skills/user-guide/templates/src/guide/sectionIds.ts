/* ============================================================================
   The User Guide's addresses.

   Every topic and section has an id fixed here, as a literal list, so that a (?)
   on a page — `<HelpTip section="rec.field-name" />` — is checked by the compiler,
   and a section renamed or removed in the content breaks the build at every (?)
   that pointed at it rather than leaving a button that opens nowhere.

   `guideContent.test.ts` asserts the content places every id here exactly once,
   so the list and the content cannot drift apart in either direction.

   Naming: topics are `<page>.<topic>`; sections are `<feature prefix>.<slug>`,
   with one short prefix per topic (e.g. `rec.` for "Records"). Field sections are
   `<prefix>.field-<field>`. REPLACE the example ids below.
   ============================================================================ */

export const GUIDE_TOPIC_IDS = [
  'home.overview',
  'home.records',
  'settings.overview',
] as const

export type GuideTopicId = (typeof GUIDE_TOPIC_IDS)[number]

export const GUIDE_SECTION_IDS = [
  'home.where-it-fits',
  'home.views',
  'rec.overview',
  'rec.key-ideas',
  'rec.page-tour',
  'rec.toolbar',
  'rec.field-name',
  'rec.tasks',
  'rec.troubleshooting',
  'set.overview',
] as const

export type GuideSectionId = (typeof GUIDE_SECTION_IDS)[number]
