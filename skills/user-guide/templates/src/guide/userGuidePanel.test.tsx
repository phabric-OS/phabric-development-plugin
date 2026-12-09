import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { UserGuideButton } from './UserGuideButton'
import { UserGuidePanel } from './UserGuidePanel'
import { UserGuideProvider } from './UserGuideProvider'
import { useGuideLocation, useUserGuide } from './userGuideContext'
import type { GuidePageId } from './pageIds'
import type { GuideSectionId, GuideTopicId } from './sectionIds'
import { GUIDE, allSections } from './content'

/* ============================================================================
   The panel's behaviour contract, against the guide's own content — no app
   needed. Once the app is wired, ADD the app-level cases from the skill's
   checklist (button present on every page; opens on the view in use), which
   render the real <App />.
   ============================================================================ */

let scrolled: string[] = []
beforeEach(() => {
  scrolled = []
  Element.prototype.scrollIntoView = vi.fn(function (this: Element) {
    scrolled.push(this.id)
  })
})

const FIRST = GUIDE[0]
const LAST = GUIDE[GUIDE.length - 1]
/** A section that is not the first of its topic, so "deep link" is distinguishable from "opened". */
const DEEP = allSections(FIRST.topics[FIRST.topics.length - 1]).slice(-1)[0]

function Opener({ section }: { section: GuideSectionId }) {
  const guide = useUserGuide()
  return (
    <button type="button" onClick={() => guide?.open(section)}>
      Open at {section}
    </button>
  )
}

function Located({ topic }: { topic: GuideTopicId }) {
  useGuideLocation(topic)
  return null
}

function Harness({ page = FIRST.id, topic }: { page?: GuidePageId; topic?: GuideTopicId }) {
  return (
    <UserGuideProvider page={page}>
      <header>
        <UserGuideButton />
      </header>
      {topic && <Located topic={topic} />}
      <Opener section={DEEP.id} />
      <UserGuidePanel />
    </UserGuideProvider>
  )
}

async function openGuide(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'User Guide' }))
  return screen.findByRole('dialog', { name: 'User Guide' })
}

describe('User Guide — opening', () => {
  it('opens on the page in view, at its first topic', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const dialog = await openGuide(user)
    expect(within(dialog).getByRole('heading', { level: 2, name: FIRST.topics[0].title })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'User Guide', hidden: true })).toHaveAttribute('aria-expanded', 'true')
  })

  it('opens on the topic the surface registered', async () => {
    const user = userEvent.setup()
    const topic = FIRST.topics[FIRST.topics.length - 1]
    render(<Harness topic={topic.id} />)
    const dialog = await openGuide(user)
    expect(within(dialog).getByRole('heading', { level: 2, name: topic.title })).toBeInTheDocument()
  })

  it('closes on Escape and returns focus to the button', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await openGuide(user)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'User Guide' })).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'User Guide' })).toHaveFocus()
  })

  it('renders nothing without a provider', () => {
    const { container } = render(
      <>
        <UserGuideButton />
        <UserGuidePanel />
      </>,
    )
    expect(container).toBeEmptyDOMElement()
  })
})

describe('User Guide — reading', () => {
  it('switches page', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const dialog = await openGuide(user)
    const pages = within(dialog).getByRole('navigation', { name: 'Guide pages' })
    await user.click(within(pages).getByRole('button', { name: LAST.title }))
    expect(within(pages).getByRole('button', { name: LAST.title })).toHaveAttribute('aria-current', 'true')
    expect(within(dialog).getByRole('heading', { level: 2, name: LAST.topics[0].title })).toBeInTheDocument()
  })

  it('contents link scrolls to and focuses its section', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const dialog = await openGuide(user)
    const target = FIRST.topics[0].sections[FIRST.topics[0].sections.length - 1]
    const contents = within(dialog).getByRole('navigation', { name: 'On this page' })
    await user.click(within(contents).getByRole('button', { name: target.title }))
    await waitFor(() => expect(document.getElementById(`ug-${target.id}`)).toHaveFocus())
    expect(scrolled).toContain(`ug-${target.id}`)
  })

  it('a (?)-style deep link opens at its section, focused — twice in a row', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const opener = screen.getByRole('button', { name: `Open at ${DEEP.id}` })
    await user.click(opener)
    await waitFor(() => expect(document.getElementById(`ug-${DEEP.id}`)).toHaveFocus())
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await user.click(opener)
    await waitFor(() => expect(document.getElementById(`ug-${DEEP.id}`)).toHaveFocus())
    expect(scrolled.filter(id => id === `ug-${DEEP.id}`)).toHaveLength(2)
  })

  it('puts the search box in the panel header, and Escape in it clears before closing', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const dialog = await openGuide(user)
    const box = within(dialog).getByRole('searchbox', { name: 'Search the User Guide' })
    expect(dialog.querySelector('.drawer-head')).toContainElement(box)
    await user.type(box, 'zzzz')
    expect(within(dialog).getByText('No matches for "zzzz"')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(box).toHaveValue('')
    expect(screen.getByRole('dialog', { name: 'User Guide' })).toBeInTheDocument()
  })

  it('search navigates to the hit', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const dialog = await openGuide(user)
    const box = within(dialog).getByRole('searchbox', { name: 'Search the User Guide' })
    await user.type(box, DEEP.title)
    const results = within(dialog).getByRole('list', { name: 'Search results' })
    await user.click(within(results).getAllByRole('button')[0])
    expect(box).toHaveValue('')
    await waitFor(() => expect(document.activeElement?.id).toMatch(/^ug-/))
  })

  it('offers Next Page at the last topic of a page, and nothing after the last page', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const dialog = await openGuide(user)
    const topics = within(dialog).queryByRole('navigation', { name: 'Topics' })
    if (topics) {
      const last = FIRST.topics[FIRST.topics.length - 1]
      await user.click(within(topics).getByRole('button', { name: new RegExp(`^${last.title}`) }))
    }
    const next = within(dialog).getByRole('navigation', { name: 'Continue reading' })
    expect(within(next).getByRole('button', { name: /^Next Page/ })).toBeInTheDocument()

    const pages = within(dialog).getByRole('navigation', { name: 'Guide pages' })
    await user.click(within(pages).getByRole('button', { name: LAST.title }))
    const lastTopics = within(dialog).queryByRole('navigation', { name: 'Topics' })
    if (lastTopics) {
      const t = LAST.topics[LAST.topics.length - 1]
      await user.click(within(lastTopics).getByRole('button', { name: new RegExp(`^${t.title}`) }))
    }
    expect(within(dialog).queryByRole('navigation', { name: 'Continue reading' })).not.toBeInTheDocument()
  })
})
