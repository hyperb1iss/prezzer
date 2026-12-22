import { motion } from 'motion/react'
import { springs } from '../motion/animations'

export interface Stat {
  value: string
  label: string
}

/** Stat callouts stacked along the right edge. */
export function StatRail({ stats }: { stats: Stat[] }) {
  return (
    <aside aria-label="Key statistics" className="prezzer-stat-rail">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.label}
          className="prezzer-stat"
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ ...springs.smooth, delay: 0.4 + index * 0.12 }}
        >
          <div className="prezzer-stat-value">{stat.value}</div>
          <div className="prezzer-stat-label">{stat.label}</div>
        </motion.div>
      ))}
    </aside>
  )
}
