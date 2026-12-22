import { Component, type ReactNode } from 'react'

interface SlideBoundaryProps {
  title: string
  children: ReactNode
}

/**
 * Contains a slide that throws, so one broken component costs one slide
 * and not the talk: the deck, its chrome, and every other slide keep
 * working. The error is still reported, so the console, dev overlay, and
 * `prezzer render` all hear about it.
 */
export class SlideBoundary extends Component<SlideBoundaryProps, { message: string | null }> {
  override state = { message: null }

  static getDerivedStateFromError(error: unknown) {
    return { message: error instanceof Error ? error.message : String(error) }
  }

  override componentDidCatch(error: unknown) {
    if (typeof reportError === 'function') reportError(error)
  }

  override render() {
    if (this.state.message === null) return this.props.children
    return (
      <div className="prezzer-slide-crash">
        <p className="prezzer-slide-crash-title">{this.props.title}</p>
        <p>
          this slide could not render: <code>{this.state.message}</code>
        </p>
      </div>
    )
  }
}
