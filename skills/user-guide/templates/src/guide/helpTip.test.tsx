import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { HelpTip } from './HelpTip'
import { UserGuidePanel } from './UserGuidePanel'
import { UserGuideProvider } from './UserGuideProvider'
import { SlidePanel } from './SlidePanel'

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

describe('HelpTip', () => {
  it('renders nothing without a provider', () => {
    const { container } = render(<HelpTip section="rec.field-name" />)
    expect(container).toBeEmptyDOMElement()
  })

  it('is named for the section it opens', () => {
    render(
      <UserGuideProvider page="home">
        <HelpTip section="rec.field-name" />
      </UserGuideProvider>,
    )
    expect(screen.getByRole('button', { name: 'Help: Name' })).toBeInTheDocument()
  })

  it('opens the guide focused on its section', async () => {
    const user = userEvent.setup()
    render(
      <UserGuideProvider page="home">
        <HelpTip section="rec.field-name" />
        <UserGuidePanel />
      </UserGuideProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Help: Name' }))
    await screen.findByRole('dialog', { name: 'User Guide' })
    await waitFor(() => expect(document.getElementById('ug-rec.field-name')).toHaveFocus())
  })

  it('opens the guide over a slide-out, and Escape leaves the slide-out open', async () => {
    const user = userEvent.setup()
    function Host() {
      const [open, setOpen] = useState(true)
      return (
        <SlidePanel open={open} title="Record panel" onClose={() => setOpen(false)}>
          <input aria-label="Priority" />
          <HelpTip section="rec.field-name" />
        </SlidePanel>
      )
    }
    render(
      <UserGuideProvider page="home">
        <Host />
        <UserGuidePanel />
      </UserGuideProvider>,
    )
    const tip = screen.getByRole('button', { name: 'Help: Name' })
    await user.click(tip)
    await screen.findByRole('dialog', { name: 'User Guide' })
    await waitFor(() => expect(document.getElementById('ug-rec.field-name')).toHaveFocus())

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'User Guide' })).not.toBeInTheDocument())
    expect(screen.getByRole('dialog', { name: 'Record panel' })).toBeInTheDocument()
    expect(tip).toHaveFocus()
  })
})
