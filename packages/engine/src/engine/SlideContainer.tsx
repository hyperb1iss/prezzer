import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import {
  getTransitionSpring,
  getTransitionVariants,
  type TransitionType,
} from '../motion/animations'
import { type Theme, themeToCssVars } from '../theme/tokens'

interface SlideContainerProps {
  children: ReactNode
  direction: number
  title: string
  transition: TransitionType
  /**
   * Set when any slide in the deck carries its own theme: each slide then
   * paints its own ground, so a transition never shows one slide's text on
   * another slide's colors.
   */
  theme?: Theme | undefined
}

/** Enter/exit animation wrapper; transition personality comes from the slide def. */
export function SlideContainer({
  children,
  direction,
  title,
  transition,
  theme,
}: SlideContainerProps) {
  const variants = getTransitionVariants(transition)
  const spring = getTransitionSpring(transition)

  return (
    <motion.section
      aria-label={title}
      custom={direction}
      variants={variants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={spring}
      className="slide-container"
      style={{
        perspective: '1200px',
        transformStyle: 'preserve-3d',
        ...(theme && {
          ...themeToCssVars(theme),
          backgroundColor: theme.colors.background,
          colorScheme: theme.style.scheme,
        }),
      }}
    >
      {children}
    </motion.section>
  )
}
