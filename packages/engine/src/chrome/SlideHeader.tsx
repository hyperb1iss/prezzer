import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { useDeck } from '../engine/DeckContext'
import { springs } from '../motion/animations'
import { CreedChip } from './CreedChip'
import { tint } from './tint'

export interface SlideHeaderProps {
  title: ReactNode
  /** Names this act above the title; omit it for a title alone */
  act?: number | undefined
  /** Small tag before the act name, e.g. "war story" */
  tag?: string | undefined
  creeds?: string[] | undefined
}

/** Standard content-slide header: title, optional act line above, creed chips right. */
export function SlideHeader({ act, title, tag, creeds }: SlideHeaderProps) {
  const { acts } = useDeck()
  const actDef = acts.find((candidate) => candidate.number === act)
  return (
    <header className="prezzer-slide-header">
      <div className="prezzer-slide-header-copy">
        {(tag || act !== undefined) && (
          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...springs.snappy, delay: 0.05 }}
            className="prezzer-slide-eyebrow"
          >
            {tag && <span className="prezzer-slide-tag">{tag}</span>}
            {act !== undefined && (
              <span className="prezzer-slide-act" style={actDef && tint(actDef.color)}>
                {actDef?.title ?? `act ${act}`}
              </span>
            )}
          </motion.div>
        )}
        <motion.h2
          initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ ...springs.smooth, delay: 0.12 }}
          className="prezzer-slide-title"
        >
          {title}
        </motion.h2>
      </div>
      {creeds && creeds.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springs.smooth, delay: 0.3 }}
          className="prezzer-slide-creeds"
        >
          {creeds.map((creed) => (
            <CreedChip key={creed} label={creed} />
          ))}
        </motion.div>
      )}
    </header>
  )
}
