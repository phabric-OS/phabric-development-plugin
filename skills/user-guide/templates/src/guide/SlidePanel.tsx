/**
 * SlidePanel — the right-edge, modal slide-out the User Guide lives in.
 *
 * Copied from the reference implementation (SCX_AER_USReqAndOrder). If the host app
 * already has a slide-out with ALL of: focus trap, inert background, Escape-to-close,
 * focus restore, a header `actions` slot, `width="half"`, and an open-panel STACK
 * (only the top panel answers Escape/Tab) — use it instead and delete this file.
 * Otherwise keep this one; the stack is what lets the guide open from a (?) inside
 * another slide-out without one Escape closing both.
 *
 * It consumes the design system's `.drawer` / `.drawer-scrim` / `.drawer-head/-body/-foot`
 * classes (portal.css) plus the `ug-panel-*` overrides in guide.css.
 */
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon, IconChip, useTransition } from '@ds'
import './guide.css'

/* Dev tooling mounts its own overlays as direct body children — the Impeccable
   live bar and picker, the annotate badge. They are not app content; they are
   the instrument someone is using to look at the app, so inerting them kills
   the toolbar the moment a panel opens and there is no way to get it back
   without closing the panel. None of these ids exist in a production bundle,
   so the guard costs nothing there. */
const DEV_TOOLING_ID_PREFIXES = ['impeccable-', 'claude-']

const isDevToolingOverlay = (element: Element) =>
  DEV_TOOLING_ID_PREFIXES.some((prefix) => element.id.startsWith(prefix))

/* Every panel on screen, oldest first. A panel can open ON TOP of another — the User
   Guide opened from a (?) inside the profile panel is the case that needs it — and
   both keydown handlers sit on the document. Without this, one Escape closed both
   panels (the lower one's unsaved-changes prompt included), and the lower panel's
   Tab trap pulled focus back out of the upper one. Only the top panel answers. */
const openStack: HTMLElement[] = []

export interface SlidePanelProps {
  /** Show/hide. The panel stays mounted through its exit so closing animates out. */
  open: boolean
  /** Called on scrim click, the close button, and Escape. */
  onClose: () => void
  title: string
  /** Secondary line under the heading. */
  desc?: string
  /** Lucide icon name, rendered as an IconChip beside the heading. */
  icon?: string
  children?: ReactNode
  /**
   * Buttons on the header row, immediately before the close control.
   *
   * For a panel whose actions belong beside the way out rather than at the far end
   * of a scroll — which is every panel tall enough that a footer would be somewhere
   * an author has to travel to. Rendered before the close button so the close stays
   * the last thing in the row and in the tab order.
   */
  actions?: ReactNode
  /** Typically action Buttons. */
  footer?: ReactNode
  /** Fired once the exit has finished and the panel has unmounted. */
  onExited?: () => void
  /**
   * How much of the viewport the panel takes.
   *
   * `'default'` is the design system's 440px drawer, which is right for a form.
   * `'half'` is half the viewport, for a panel whose content is a TABLE — a
   * comparison needs its columns side by side, and at 440px the Testbench's
   * dimension table grew its own horizontal scrollbar while the header's profile
   * id overlapped the vendor name. `'wide'` is three quarters, for a panel holding
   * a rail beside a content pane — see `.ug-panel-wide` in guide.css for the
   * floor that keeps that interior from collapsing into two unusable columns on a
   * small window. Each has its own floor for its own reason.
   *
   * @default 'default'
   */
  width?: 'default' | 'half' | 'wide'
}

/* Deliberately not filtered by visibility: jsdom performs no layout, so every
   `offsetParent` is null there and a visibility filter would empty this list in
   exactly the tests that prove the trap works. The design system's Select
   trigger is a `div tabindex="0"`, which is why the tabindex clause matters. */
const FOCUSABLE = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

export function SlidePanel({
  open,
  onClose,
  title,
  desc,
  icon,
  children,
  actions,
  footer,
  onExited,
  width = 'default',
}: SlidePanelProps) {
  const { mounted, active } = useTransition(open, { scope: 'panel', onExited })
  const scrimRef = useRef<HTMLDivElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const titleId = useId()

  /* Read through a ref so the effect below can key on `shown` ALONE. Callers
     pass `onClose` inline, so it gets a fresh identity every
     render; in the dependency array that would tear the trap down and rebuild
     it on each keystroke — un-inerting the page and yanking focus back to the
     trigger mid-edit. */
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  /* On screen AND opening/open — not merely mounted. `mounted` stays true
     through the exit, and by then the panel is on its way out: the background
     should already be interactive again and focus already back on the trigger,
     rather than both waiting on an animation. */
  const shown = mounted && open

  useEffect(() => {
    if (!shown) return
    const panel = panelRef.current
    const scrim = scrimRef.current
    if (!panel || !scrim) return

    const restoreTo = document.activeElement instanceof HTMLElement ? document.activeElement : null

    /* The background, made inert — every body child except our own scrim. Not
       `#root` by name: the player mounts the app there but a test renders into
       a container RTL appends to the body, and a dialog that is only modal in
       production is not worth having. Elements already inert are left alone and
       left out of the undo list, so nothing else's state is clobbered. */
    const inerted: Element[] = []
    for (const child of Array.from(document.body.children)) {
      if (child === scrim || child.hasAttribute('inert')) continue
      if (isDevToolingOverlay(child)) continue
      child.setAttribute('inert', '')
      inerted.push(child)
    }

    /* The panel itself, not its first focusable: that would be the close
       button, and announcing "Close" as the way into a form the author just
       asked for is a poor read. The container carries the accessible name. */
    panel.focus()
    openStack.push(panel)

    const onKeyDown = (event: KeyboardEvent) => {
      if (openStack[openStack.length - 1] !== panel) return
      if (event.key === 'Escape') {
        closeRef.current()
        return
      }
      if (event.key !== 'Tab') return

      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (items.length === 0) {
        event.preventDefault()
        panel.focus()
        return
      }

      const first = items[0]
      const last = items[items.length - 1]
      const focused = document.activeElement
      const inside = focused instanceof Node && panel.contains(focused)

      if (event.shiftKey) {
        /* From the panel container itself, Shift+Tab has nowhere earlier to go
           inside — wrap to the end rather than escaping to the page. */
        if (!inside || focused === first || focused === panel) {
          event.preventDefault()
          last.focus()
        }
        return
      }
      if (!inside || focused === last) {
        event.preventDefault()
        first.focus()
      }
    }

    /* On the document, not the panel: a keystroke that arrives while focus has
       somehow escaped would never bubble through the panel, and that is the one
       case a trap exists for. */
    document.addEventListener('keydown', onKeyDown, true)

    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      const at = openStack.indexOf(panel)
      if (at !== -1) openStack.splice(at, 1)
      for (const element of inerted) element.removeAttribute('inert')
      /* Only reclaim focus we still hold. If the author has clicked into the
         page since, moving them back to the trigger would be the panel
         stealing focus on its way out. */
      if (document.activeElement instanceof Node && panel.contains(document.activeElement)) {
        restoreTo?.focus()
      }
    }
  }, [shown])

  if (!mounted) return null

  return createPortal(
    <div
      className={'drawer-scrim ug-panel-scrim' + (active ? ' open' : '')}
      ref={scrimRef}
      onClick={() => onClose()}
    >
      <div
        className={
          'drawer ug-panel' +
          (width === 'wide' ? ' ug-panel-wide' : '') +
          (width === 'half' ? ' ug-panel-half' : '') +
          (active ? ' open' : '')
        }
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        /* Focusable but not tabbable: the effect above focuses it on open, and
           it must not become a stop in the panel's own tab cycle. */
        tabIndex={-1}
        onClick={event => event.stopPropagation()}
      >
        <header className="drawer-head">
          {icon && <IconChip name={icon} />}
          <div className="ug-panel-titles">
            <h2 className="ug-panel-title" id={titleId}>
              {title}
            </h2>
            {desc && <p className="ug-panel-desc">{desc}</p>}
          </div>
          {actions && <div className="ug-panel-actions">{actions}</div>}
          <button type="button" className="ug-panel-x" aria-label="Close" onClick={() => onClose()}>
            <Icon name="x" size={18} />
          </button>
        </header>

        {children && <div className="drawer-body">{children}</div>}
        {footer && <div className="drawer-foot ug-panel-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
