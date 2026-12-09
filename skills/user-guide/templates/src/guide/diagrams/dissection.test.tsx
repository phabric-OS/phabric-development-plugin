import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Dissection } from './Dissection'
import { DIAGRAMS } from './index'
import type { DiagramId } from './ids'

const IDS = Object.keys(DIAGRAMS) as DiagramId[]

describe('Dissection', () => {
  it.each(IDS)('%s draws a scalable, named picture with its legend', id => {
    const { spec } = DIAGRAMS[id]
    const { container, unmount } = render(<Dissection id={id} />)
    const img = screen.getByRole('img', { name: spec.title })
    /* Inline, in code: a viewBox and no fixed size, so it scales with the half-width panel. */
    expect(img).toHaveAttribute('viewBox', spec.viewBox)
    expect(img).not.toHaveAttribute('width')
    expect(img).not.toHaveAttribute('height')

    const legend = container.querySelector('ol.ug-legend') as HTMLElement
    const items = within(legend).getAllByRole('listitem')
    expect(items).toHaveLength(spec.pins.length)
    items.forEach((li, i) => expect(li.textContent).toContain(spec.pins[i].label))
    /* The legend's numbers are what running text cites — never hidden from screen readers. */
    expect(legend.querySelector('[aria-hidden="true"]')).toBeNull()

    expect(img.querySelectorAll('.ug-pin')).toHaveLength(spec.pins.length)
    unmount()
  })

  it('makes a targeted legend entry a button that reports its section', async () => {
    const entry = Object.values(DIAGRAMS).find(d => d.spec.pins.some(p => p.target))
    expect(entry, 'at least one diagram should link a pin to a section').toBeDefined()
    const pin = entry!.spec.pins.find(p => p.target)!
    const user = userEvent.setup()
    const onPinTarget = vi.fn()
    render(<Dissection id={entry!.spec.id} onPinTarget={onPinTarget} />)
    const legendButton = screen.getAllByRole('button').find(b => b.textContent?.includes(pin.label))!
    await user.click(legendButton)
    expect(onPinTarget).toHaveBeenCalledWith(pin.target)
  })
})
