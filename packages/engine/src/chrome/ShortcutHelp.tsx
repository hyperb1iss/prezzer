import { motion } from 'motion/react'
import { useEffect, useRef } from 'react'

interface ShortcutHelpProps {
  onClose: () => void
}

const shortcuts: readonly { keys: string[]; action: string }[] = [
  { keys: ['space', '→', 'pgdn'], action: 'next widget, beat, or slide' },
  { keys: ['←', 'pgup'], action: 'previous beat or slide' },
  { keys: ['shift + →'], action: 'whole slide, skipping beats' },
  { keys: ['1–9'], action: 'jump straight to a slide' },
  { keys: ['home', 'end'], action: 'first or last slide' },
  { keys: ['g'], action: 'grid overview' },
  { keys: ['n'], action: 'speaker notes' },
  { keys: ['p'], action: 'presenter window' },
  { keys: ['b', '.'], action: 'cover the screen' },
  { keys: ['f'], action: 'fullscreen' },
  { keys: ['d'], action: 'deny mode' },
  { keys: ['a'], action: 'autoplay signal' },
  { keys: ['?'], action: 'this overlay' },
  { keys: ['esc'], action: 'close overlays, exit fullscreen' },
]

/** `?` overlay listing the deck's keyboard vocabulary. */
export function ShortcutHelp({ onClose }: ShortcutHelpProps) {
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement
    dialogRef.current?.focus()
    return () => {
      if (previous instanceof HTMLElement) previous.focus()
    }
  }, [])

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="prezzer-help-title"
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="prezzer-overlay prezzer-help-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="prezzer-help-panel">
        <h2 id="prezzer-help-title" className="prezzer-help-title">
          keyboard
        </h2>
        <dl className="prezzer-help-list">
          {shortcuts.map(({ keys, action }) => (
            <div key={action} className="prezzer-help-row">
              <dt>
                {keys.map((key) => (
                  <kbd key={key}>{key}</kbd>
                ))}
              </dt>
              <dd>{action}</dd>
            </div>
          ))}
        </dl>
        <p className="prezzer-help-hint">
          ? or esc to close. swipe and tap work everywhere the keys do.
        </p>
      </div>
    </motion.div>
  )
}
