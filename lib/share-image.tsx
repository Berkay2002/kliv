import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

const [WHITE, BLACK, RED, SAGE] = ['#fff', '#000', '#d8231c', '#a7af9b']
const TAN = Math.tan(Math.PI / 6)
/** `ground` is the surface, `bars` the shape on it, and `last` the bar that matters most. */
const LOOKS = {
  white: { ground: WHITE, ink: BLACK, bars: BLACK, last: BLACK },
  trial: { ground: WHITE, ink: BLACK, bars: BLACK, last: RED },
  sage: { ground: SAGE, ink: BLACK, bars: BLACK, last: BLACK },
  black: { ground: BLACK, ink: WHITE, bars: WHITE, last: WHITE },
}

interface ShareImageProps {
  title: string
  look?: keyof typeof LOOKS
  /** Under the title, a line each. */
  facts?: string[]
  /** The first and the last day, as from shortDate(). They stand on red bars. */
  days?: string[][]
}

/** A bar that hangs from the top and is cut like the club's mark. */
const Bar = ({ width, height, color, children }: { width: number; height: number; color: string; children?: React.ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', width, height, padding: '56px 0 0 28px', color: WHITE, background: color, clipPath: `polygon(0 0, ${width}px 0, ${width}px ${height}px, 0 ${height - width * TAN}px)` }}>
    {children}
  </div>
)

/** Only what our font holds, or next/og fetches emoji and other alphabets from outside, and fails without them. */
const drawable = (text: string) =>
  text.normalize('NFC').replace(/[^ -~\u00a0-\u0131\u0134-\u0148\u014a-\u017e–—‘’“”•…]/g, '').replace(/ +/g, ' ').trim()

/** The picture that chats and social media show with a link, drawn from the page's own words. */
export async function shareImage({ look = 'white', days, ...text }: ShareImageProps) {
  const title = drawable(text.title)
  const facts = (text.facts ?? []).map(drawable).filter(Boolean)
  const { ground, ink, bars, last } = LOOKS[look]
  const longest = Math.max(...title.split(/\s/).map(word => word.length))
  const size = title.length > 45 || longest > 18 ? 56 : title.length > 20 || longest > 12 ? 80 : 120
  const font = await readFile(join(process.cwd(), 'lib/familjen-bold.ttf'))
  return new ImageResponse(
    <div style={{ display: 'flex', width: '100%', height: '100%', background: ground, color: ink, fontFamily: 'Familjen', letterSpacing: '-0.03em' }}>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 720, padding: '56px 0 56px 68px' }}>
        <div style={{ fontSize: 48 }}>Kliv IF</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: size, lineHeight: 1, letterSpacing: '-0.045em', wordBreak: 'break-word', lineClamp: 5, display: 'block', textWrap: 'balance' }}>{title}</div>
          {facts.map((fact, i) => <div key={fact} style={{ fontSize: 36, lineHeight: 1.25, letterSpacing: '-0.01em', marginTop: i === 0 ? 24 : 0, lineClamp: 1, display: 'block' }}>{fact}</div>)}
        </div>
      </div>
      <div style={{ position: 'absolute', top: 0, right: 56, display: 'flex', gap: 12 }}>
        {days
          ? days.map(([weekday, day, month], i) => (
              <Bar key={i} width={190} height={390 + i * 202 * TAN} color={RED}>
                <div style={{ fontSize: 44, lineHeight: 1 }}>{weekday}</div>
                <div style={{ fontSize: 120, lineHeight: 1, letterSpacing: '-0.05em' }}>{day}</div>
                <div style={{ fontSize: 44, lineHeight: 1 }}>{month}</div>
              </Bar>
            ))
          : [0, 1, 2, 3].map(i => <Bar key={i} width={90} height={330 + i * 102 * TAN} color={i === 3 ? last : bars} />)}
      </div>
    </div>,
    { width: 1200, height: 630, fonts: [{ name: 'Familjen', data: font, weight: 700 }] },
  )
}
