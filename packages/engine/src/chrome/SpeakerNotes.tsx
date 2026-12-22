import { motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { useDeck } from '../engine/DeckContext'

/** `n` overlay for speaker notes. Unscaled for readability. */
export function SpeakerNotes() {
  const { slideIndex, beat, slides } = useDeck()
  const panelRef = useRef<HTMLElement>(null)
  const def = slides[slideIndex]

  // Focus announces the panel to screen readers and gives it back on close.
  useEffect(() => {
    const previous = document.activeElement
    panelRef.current?.focus()
    return () => {
      if (previous instanceof HTMLElement) previous.focus()
    }
  }, [])

  if (!def) return null

  return (
    <motion.aside
      ref={panelRef}
      aria-label="Speaker notes"
      tabIndex={-1}
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 300, damping: 32 }}
      className="prezzer-speaker-notes"
    >
      <div className="prezzer-speaker-notes-header">
        <span className="prezzer-speaker-notes-title">
          {def.title}
          {def.deep && ' ▽'}
        </span>
        {def.beats > 1 && (
          <span>
            beat {beat + 1}/{def.beats}
          </span>
        )}
        <span className="prezzer-speaker-notes-hint">n to close</span>
      </div>
      <ul className="prezzer-speaker-notes-list">
        {def.notes.map((note, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: notes are static text and may repeat
          <li key={index}>{note}</li>
        ))}
        {def.notes.length === 0 && <li>no notes for this slide</li>}
      </ul>
    </motion.aside>
  )
}
