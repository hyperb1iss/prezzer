import type { CSSProperties, ReactNode } from 'react'
import { Backdrop } from '../backdrop/Backdrop'
import { SlideHeader, type SlideHeaderProps } from '../chrome/SlideHeader'
import { tint } from '../chrome/tint'
import { CodeBlock, type CodeBlockProps } from '../code/CodeBlock'
import { Beat } from '../engine/Beat'
import { useDeckTheme } from '../engine/DeckContext'
import { type BackdropKind, themeSeries } from '../theme/tokens'

export { Backdrop, type BackdropProps } from '../backdrop/Backdrop'
export { CodeBlock, type CodeBlockProps } from '../code/CodeBlock'

/**
 * Reveal a list one item per beat. `true` keeps the first beat for the
 * title alone (declare `beats: items + 1`); a number names the beat the
 * first item lands on, so `0` shows it from the start.
 */
export type Reveal = boolean | number

/** A list item whose content arrives on its own beat when the list reveals. */
function Item({
  index,
  reveal = false,
  className,
  style,
  children,
}: {
  index: number
  reveal?: Reveal | undefined
  className?: string
  style?: CSSProperties
  children: ReactNode
}) {
  const body = (
    <div className={className} style={style}>
      {children}
    </div>
  )
  return (
    <li>
      {reveal === false ? body : <Beat at={index + (reveal === true ? 1 : reveal)}>{body}</Beat>}
    </li>
  )
}

type HeaderProps = Pick<SlideHeaderProps, 'act' | 'tag' | 'creeds'>

export interface ContentProps extends HeaderProps {
  title?: ReactNode
  children: ReactNode
}

/** A title and a body that fills the rest of the slide. The other layouts build on it. */
export function Content({ title, children, ...header }: ContentProps) {
  return (
    <div className="prezzer-layout">
      {title !== undefined && <SlideHeader title={title} {...header} />}
      <div className="prezzer-layout-body">{children}</div>
    </div>
  )
}

export interface CoverProps {
  title: ReactNode
  subtitle?: ReactNode
  /** Speaker, event, or date, set apart at the foot of the slide */
  meta?: ReactNode
  /** Figure behind the title: the theme's own, a named one, or `false` for none */
  backdrop?: BackdropKind | false | undefined
}

/** Opening slide: a large title on the left, the theme's figure on the right. */
export function Cover({ title, subtitle, meta, backdrop }: CoverProps) {
  return (
    <div className="prezzer-layout prezzer-cover">
      {backdrop !== false && <Backdrop kind={backdrop} />}
      <h1>{title}</h1>
      {subtitle !== undefined && <p className="prezzer-cover-subtitle">{subtitle}</p>}
      {meta !== undefined && <p className="prezzer-cover-meta">{meta}</p>}
    </div>
  )
}

export interface SectionProps {
  title: ReactNode
  /** Shown large beside the title, for talks whose parts are numbered */
  number?: ReactNode
  subtitle?: ReactNode
  backdrop?: BackdropKind | false | undefined
}

/** Chapter break: the theme's primary color edge to edge. */
export function Section({ title, number, subtitle, backdrop }: SectionProps) {
  return (
    <div className="prezzer-layout prezzer-section">
      {backdrop !== false && <Backdrop kind={backdrop} opacity={0.18} />}
      {number !== undefined && <p className="prezzer-section-number">{number}</p>}
      <h2>{title}</h2>
      {subtitle !== undefined && <p className="prezzer-section-subtitle">{subtitle}</p>}
    </div>
  )
}

export interface StatementProps {
  children: ReactNode
  /** Attribution; its presence makes the statement a quotation */
  by?: ReactNode
}

/** One sentence, as large as it goes. */
export function Statement({ children, by }: StatementProps) {
  return (
    <div className="prezzer-layout prezzer-statement">
      {by === undefined ? (
        <p>{children}</p>
      ) : (
        <figure>
          <blockquote>{children}</blockquote>
          <figcaption>{by}</figcaption>
        </figure>
      )}
    </div>
  )
}

export interface SplitProps extends HeaderProps {
  title?: ReactNode
  /** Column widths as a ratio, e.g. `2:3` */
  ratio?: `${number}:${number}` | undefined
  left: ReactNode
  right: ReactNode
}

/** Two columns under one title. */
export function Split({ left, right, ratio = '1:1', ...content }: SplitProps) {
  const [first, second] = ratio.split(':')
  return (
    <Content {...content}>
      <div className="prezzer-split" style={{ gridTemplateColumns: `${first}fr ${second}fr` }}>
        <div>{left}</div>
        <div>{right}</div>
      </div>
    </Content>
  )
}

export interface TitledItem {
  title: string
  body?: ReactNode
}

export interface PointsProps extends HeaderProps {
  title?: ReactNode
  items: readonly ReactNode[]
  reveal?: Reveal | undefined
}

/** A short list, one idea per line. */
export function Points({ items, reveal, ...content }: PointsProps) {
  return (
    <Content {...content}>
      <ul className="prezzer-points">
        {items.map((item, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: points are positional and may be any node
          <Item key={index} index={index} reveal={reveal} className="prezzer-point">
            {item}
          </Item>
        ))}
      </ul>
    </Content>
  )
}

export interface CardsProps extends HeaderProps {
  title?: ReactNode
  items: readonly TitledItem[]
  /** Cards per row; up to four side by side by default */
  columns?: number | undefined
  reveal?: Reveal | undefined
}

/** Parallel ideas side by side, each in the next color of the theme's series. */
export function Cards({
  items,
  columns = Math.min(items.length, 4),
  reveal,
  ...content
}: CardsProps) {
  const series = themeSeries(useDeckTheme())
  return (
    <Content {...content}>
      <ul
        className="prezzer-cards"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {items.map(({ title, body }, index) => (
          <Item
            key={title}
            index={index}
            reveal={reveal}
            className="prezzer-card"
            style={tint(series[index % series.length] ?? 'currentColor')}
          >
            <h3>{title}</h3>
            {body !== undefined && <div>{body}</div>}
          </Item>
        ))}
      </ul>
    </Content>
  )
}

export interface StepsProps extends HeaderProps {
  title?: ReactNode
  items: readonly TitledItem[]
  reveal?: Reveal | undefined
}

/** An ordered process, left to right along one line. */
export function Steps({ items, reveal, ...content }: StepsProps) {
  return (
    <Content {...content}>
      <ol
        className="prezzer-steps"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map(({ title, body }, index) => (
          <Item key={title} index={index} reveal={reveal} className="prezzer-step">
            <span className="prezzer-step-number">{index + 1}</span>
            <h3>{title}</h3>
            {body !== undefined && <div>{body}</div>}
          </Item>
        ))}
      </ol>
    </Content>
  )
}

export interface CompareSide {
  title: string
  items: readonly ReactNode[]
}

export interface CompareProps extends HeaderProps {
  title?: ReactNode
  /** The side being left behind, set back in muted ink */
  before: CompareSide
  /** The side being argued for */
  after: CompareSide
  reveal?: Reveal | undefined
}

/** Two lists against each other, with the weight on the second. */
export function Compare({ before, after, reveal, ...content }: CompareProps) {
  return (
    <Content {...content}>
      <ul className="prezzer-compare">
        {[before, after].map(({ title, items }, index) => (
          <Item
            key={title}
            index={index}
            reveal={reveal}
            className={index === 0 ? 'prezzer-compare-before' : 'prezzer-compare-after'}
          >
            <h3>{title}</h3>
            <ul>
              {items.map((item, position) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: items are positional and may be any node
                <li key={position}>{item}</li>
              ))}
            </ul>
          </Item>
        ))}
      </ul>
    </Content>
  )
}

export interface Figure {
  value: ReactNode
  label: string
  detail?: ReactNode
}

export interface NumbersProps extends HeaderProps {
  title?: ReactNode
  items: readonly Figure[]
  reveal?: Reveal | undefined
}

/** One number fills the slide; several share it. */
export function Numbers({ items, reveal, ...content }: NumbersProps) {
  return (
    <Content {...content}>
      <ul className="prezzer-numbers" data-count={items.length}>
        {items.map(({ value, label, detail }, index) => (
          <Item key={label} index={index} reveal={reveal}>
            <div className="prezzer-number-value">{value}</div>
            <div className="prezzer-number-label">{label}</div>
            {detail !== undefined && <div className="prezzer-number-detail">{detail}</div>}
          </Item>
        ))}
      </ul>
    </Content>
  )
}

export interface CodeProps extends HeaderProps, CodeBlockProps {
  title?: ReactNode
  /** Aside set beside the code */
  children?: ReactNode
}

/** Source code, with an optional aside and a line focus that moves by beat. */
export function Code({ code, language, focus, numbered, children, ...content }: CodeProps) {
  const block = <CodeBlock code={code} language={language} focus={focus} numbered={numbered} />
  return children === undefined ? (
    <Content {...content}>{block}</Content>
  ) : (
    <Split {...content} ratio="3:2" left={block} right={children} />
  )
}

export interface PictureProps {
  src: string
  alt: string
  title?: ReactNode
  children?: ReactNode
  /** Which side the picture takes; `full` runs it edge to edge */
  side?: 'left' | 'right' | 'full' | undefined
  /** `contain` keeps all of the picture visible instead of filling the space */
  fit?: 'cover' | 'contain' | undefined
}

/** A picture that bleeds off the slide, with words beside or over it. */
export function Picture({
  src,
  alt,
  title,
  children,
  side = 'right',
  fit = 'cover',
}: PictureProps) {
  return (
    <div className="prezzer-picture" data-side={side}>
      <img src={src} alt={alt} style={{ objectFit: fit }} />
      {(title !== undefined || children !== undefined) && (
        <div className="prezzer-picture-copy">
          {title !== undefined && <h2>{title}</h2>}
          {children !== undefined && <div>{children}</div>}
        </div>
      )}
    </div>
  )
}
