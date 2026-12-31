// lib/employee-post/render.tsx
// Satori (next/og) layouts. Every multi-child div needs display:flex.
import type { ReactElement } from 'react'
import type { DecorId, LayoutId, Palette, TemplateId } from './config'
import {
  Corporate, Sky, Ribbon, Gold, Cream, Navy, Ember, BlueSplit, BlueFrame, BlueCard, Lantern, Bauble, Photo,
  SkyArch, SkyFade, SkyCircle, SkyCutout, SkyPolaroid
} from './templates'
import { textStyle, type TextStyles } from './fonts'

export interface CardImage {
  uri: string // png data URI
  ratio: number // width / height
}

export interface CardData {
  name: string
  designation: string
  headline: string
  subline: string
  badge: string
  photo: string | null // png/jpeg data URI
  logo: string | null // png data URI
  logoRatio: number
  logoScale: number
  company: string
  w: number
  h: number
  palette: Palette
  layout: LayoutId
  decor: DecorId
  template: TemplateId
  script: string
  label: string
  tagline: string // second title line when the headline would repeat the script
  site: string
  email: string
  styles: TextStyles
  balloons: { tr: CardImage | null; bl: CardImage | null }
  cake: CardImage | null // Cream template: bottom-right cake
  bg: string | null // Cream / Ribbon / Navy templates: background image data URI
}

const FONT = 'Inter'

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

const nameSize = (n: string) => (n.length > 26 ? 54 : n.length > 18 ? 64 : 76)
const splitNameSize = (n: string) => (n.length > 22 ? 42 : n.length > 14 ? 52 : 62)
const posterNameSize = (n: string) => (n.length > 26 ? 58 : n.length > 18 ? 70 : 84)

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')

/* ---------- Building blocks ---------- */

function Avatar({ photo, name, size, ring, color }: { photo: string | null; name: string; size: number; ring: string; color: string }) {
  return (
    <Photo
      photo={photo}
      name={name}
      size={size}
      radius={Math.round(size * 0.14)}
      bw={12}
      bc={ring}
      color={color}
      shadow={`0 30px 80px rgba(0,0,0,0.38), 0 0 0 10px ${rgba(ring, 0.18)}`}
    />
  )
}

function Logo({ logo, ratio, height, color, scale, pill = true }: { logo: string | null; ratio: number; height: number; color: string; scale: number; pill?: boolean }) {
  const inner = !logo ? (
    <div style={{ display: 'flex', fontSize: Math.round(40 * scale), fontWeight: 700, color: pill ? '#111111' : color, letterSpacing: 8 }}>ANTHEM</div>
  ) : (
    (() => {
      const w = Math.min(Math.round(height * scale * ratio), Math.round(380 * scale))
      return <img src={logo} width={w} height={Math.round(w / ratio)} />
    })()
  )
  if (!pill) return inner
  return (
    <div style={{ display: 'flex', alignItems: 'center', background: '#FFFFFF', borderRadius: 22, padding: '10px 22px' }}>
      {inner}
    </div>
  )
}

function Footer({ company, c }: { company: string; c: Palette }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
      <div style={{ display: 'flex', width: 56, height: 5, borderRadius: 5, background: rgba(c.accent, 0.8) }} />
      <div style={{ display: 'flex', fontSize: 20, fontWeight: 700, letterSpacing: 6, color: c.sub, textTransform: 'uppercase' }}>{company}</div>
      <div style={{ display: 'flex', width: 56, height: 5, borderRadius: 5, background: rgba(c.accent, 0.8) }} />
    </div>
  )
}

// x, y (fraction of canvas), size, rotation, shape (0 circle / 1 bar), colour (0 accent / 1 white)
const CONFETTI: [number, number, number, number, number, number][] = [
  [0.06, 0.1, 22, 20, 1, 0], [0.15, 0.22, 14, 0, 0, 1], [0.88, 0.08, 26, 35, 1, 1], [0.94, 0.2, 16, 0, 0, 0],
  [0.04, 0.4, 18, 60, 1, 1], [0.96, 0.42, 20, 10, 1, 0], [0.08, 0.62, 16, 0, 0, 0], [0.92, 0.64, 24, 45, 1, 1],
  [0.05, 0.82, 26, 15, 1, 0], [0.18, 0.92, 14, 0, 0, 1], [0.84, 0.9, 20, 30, 1, 0], [0.95, 0.8, 14, 0, 0, 1],
  [0.3, 0.04, 12, 0, 0, 0], [0.7, 0.04, 12, 0, 0, 1],
]

function Decor({ w, h, c, kind }: { w: number; h: number; c: Palette; kind: DecorId }) {
  if (kind === 'none') return null
  const wrap = { position: 'absolute' as const, top: 0, left: 0, width: w, height: h, display: 'flex' }

  if (kind === 'confetti') {
    return (
      <div style={wrap}>
        <div style={{ position: 'absolute', top: -200, right: -200, width: 640, height: 640, borderRadius: 640, background: `radial-gradient(circle, ${rgba(c.accent, 0.28)} 0%, rgba(255,255,255,0) 70%)` }} />
        {CONFETTI.map(([x, y, s, r, shape, col], i) => (
          <div
            key={i}
            style={{
              position: 'absolute', left: Math.round(x * w), top: Math.round(y * h),
              width: shape ? s * 0.6 : s, height: shape ? s * 1.8 : s, borderRadius: shape ? 4 : s,
              background: col ? 'rgba(255,255,255,0.55)' : rgba(c.accent, 0.75), transform: `rotate(${r}deg)`,
            }}
          />
        ))}
      </div>
    )
  }

  if (kind === 'burst') {
    const cx = w / 2
    const cy = h * 0.42
    return (
      <div style={wrap}>
        {[1000, 780, 560].map((d, i) => (
          <div key={d} style={{ position: 'absolute', left: cx - d / 2, top: cy - d / 2, width: d, height: d, borderRadius: d, border: `2px solid ${rgba(c.accent, 0.16 + i * 0.06)}` }} />
        ))}
        <div style={{ position: 'absolute', left: cx - 360, top: cy - 360, width: 720, height: 720, borderRadius: 720, background: `radial-gradient(circle, ${rgba(c.accent, 0.22)} 0%, rgba(255,255,255,0) 70%)` }} />
      </div>
    )
  }

  // rings
  return (
    <div style={wrap}>
      <div style={{ position: 'absolute', top: -260, right: -260, width: 700, height: 700, borderRadius: 700, border: `2px solid ${rgba(c.accent, 0.25)}` }} />
      <div style={{ position: 'absolute', top: -140, right: -140, width: 460, height: 460, borderRadius: 460, background: `radial-gradient(circle, ${rgba(c.accent, 0.2)} 0%, rgba(255,255,255,0) 70%)` }} />
      <div style={{ position: 'absolute', bottom: -300, left: -300, width: 760, height: 760, borderRadius: 760, border: `2px solid ${rgba(c.accent, 0.2)}` }} />
    </div>
  )
}

/* ---------- Classic layouts ---------- */

function Centered(d: CardData) {
  const { w, h, palette: c } = d
  const portrait = h > w
  const av = portrait ? 480 : 380
  const hs = d.headline.length > 30 ? 24 : d.headline.length > 22 ? 28 : 34

  const hd = textStyle(d.styles, 'headline', hs, FONT)
  const nm = textStyle(d.styles, 'name', nameSize(d.name), FONT)
  const rl = textStyle(d.styles, 'role', 36, FONT)
  const ms = textStyle(d.styles, 'message', d.subline.length > 100 ? 25 : 30, FONT)

  return (
    <div
      style={{
        position: 'relative', width: w, height: h, display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'space-between', padding: portrait ? '72px 70px 60px' : '48px 70px 44px',
        background: c.bg, color: c.text, fontFamily: FONT,
      }}
    >
      <Decor w={w} h={h} c={c} kind={d.decor} />
      <Logo logo={d.logo} ratio={d.logoRatio} height={portrait ? 96 : 84} color={c.text} scale={d.logoScale} />

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', maxWidth: 940 }}>
        <div
          style={{
            display: 'flex', padding: '10px 30px', borderRadius: 999, background: rgba(c.accent, 0.16),
            border: `2px solid ${rgba(c.accent, 0.5)}`, ...hd, fontWeight: 700, letterSpacing: 4,
            textTransform: 'uppercase', color: c.accent,
          }}
        >
          {d.headline}
        </div>

        <div style={{ display: 'flex', position: 'relative', width: av, height: av, marginTop: portrait ? 44 : 30 }}>
          <Avatar photo={d.photo} name={d.name} size={av} ring={c.accent} color={c.text} />
          {d.badge ? (
            <div style={{ position: 'absolute', left: 0, bottom: -28, width: av, display: 'flex', justifyContent: 'center' }}>
              <div style={{ display: 'flex', padding: '10px 38px', borderRadius: 999, background: c.accent, color: c.onAccent, fontSize: 38, fontWeight: 700, boxShadow: '0 12px 30px rgba(0,0,0,0.3)' }}>
                {d.badge}
              </div>
            </div>
          ) : null}
        </div>

        <div style={{ display: 'flex', marginTop: d.badge ? 58 : 40, ...nm, fontWeight: 700, lineHeight: 1.1, justifyContent: 'center' }}>
          {d.name}
        </div>
        {d.designation ? <div style={{ display: 'flex', marginTop: 12, ...rl, color: c.accent, fontWeight: 700 }}>{d.designation}</div> : null}
        {d.subline ? (
          <div style={{ display: 'flex', marginTop: 18, maxWidth: 860, ...ms, color: c.sub, lineHeight: 1.4, justifyContent: 'center' }}>{d.subline}</div>
        ) : null}
      </div>

      <Footer company={d.company} c={c} />
    </div>
  )
}

function Split(d: CardData) {
  const { w, h, palette: c } = d
  const panelW = Math.round(w * 0.42)
  const av = panelW - 80

  const hd = textStyle(d.styles, 'headline', 26, FONT)
  const nm = textStyle(d.styles, 'name', splitNameSize(d.name), FONT)
  const rl = textStyle(d.styles, 'role', 30, FONT)
  const ms = textStyle(d.styles, 'message', d.subline.length > 100 ? 26 : 30, FONT)

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', background: c.bg, color: c.text, fontFamily: FONT }}>
      <Decor w={w} h={h} c={c} kind={d.decor} />
      <div style={{ position: 'relative', display: 'flex', width: panelW, height: h, background: c.panel, alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ position: 'absolute', left: -120, top: h / 2 - 340, width: 680, height: 680, borderRadius: 680, background: `radial-gradient(circle, ${rgba(c.accent, 0.22)} 0%, rgba(255,255,255,0) 70%)` }} />
        <Avatar photo={d.photo} name={d.name} size={av} ring={c.accent} color={c.text} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between', padding: '60px 56px 52px' }}>
        <Logo logo={d.logo} ratio={d.logoRatio} height={84} color={c.text} scale={d.logoScale} />

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ display: 'flex', width: 48, height: 6, borderRadius: 6, background: c.accent }} />
            <div style={{ display: 'flex', ...hd, fontWeight: 700, letterSpacing: 5, textTransform: 'uppercase', color: c.accent }}>{d.headline}</div>
          </div>
          <div style={{ display: 'flex', marginTop: 28, ...nm, fontWeight: 700, lineHeight: 1.1 }}>{d.name}</div>
          {d.designation ? <div style={{ display: 'flex', marginTop: 14, ...rl, color: c.accent, fontWeight: 700 }}>{d.designation}</div> : null}
          {d.badge ? (
            <div style={{ display: 'flex', marginTop: 22 }}>
              <div style={{ display: 'flex', padding: '8px 28px', borderRadius: 999, background: c.accent, color: c.onAccent, fontSize: 28, fontWeight: 700 }}>{d.badge}</div>
            </div>
          ) : null}
          {d.subline ? (
            <div style={{ display: 'flex', marginTop: 34, paddingLeft: 22, borderLeft: `6px solid ${rgba(c.accent, 0.7)}` }}>
              <div style={{ display: 'flex', ...ms, color: c.sub, lineHeight: 1.45 }}>{`“${d.subline}”`}</div>
            </div>
          ) : null}
        </div>

        <div style={{ display: 'flex', fontSize: 20, fontWeight: 700, letterSpacing: 6, color: c.sub, textTransform: 'uppercase' }}>{d.company}</div>
      </div>
    </div>
  )
}

function Poster(d: CardData) {
  const { w, h, palette: c } = d

  const hd = textStyle(d.styles, 'headline', 26, FONT)
  const nm = textStyle(d.styles, 'name', posterNameSize(d.name), FONT)
  const rl = textStyle(d.styles, 'role', 38, FONT)
  const ms = textStyle(d.styles, 'message', 30, FONT)

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', background: c.bg, color: c.text, fontFamily: FONT }}>
      {d.photo ? (
        <img src={d.photo} width={w} height={h} style={{ position: 'absolute', top: 0, left: 0, objectFit: 'cover' }} />
      ) : (
        <>
          <Decor w={w} h={h} c={c} kind={d.decor} />
          <div style={{ position: 'absolute', top: 0, left: 0, width: w, height: h - 420, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 360, fontWeight: 700, color: rgba(c.accent, 0.55) }}>
            {initials(d.name)}
          </div>
        </>
      )}

      {/* colour tint, strongest at the bottom so text stays readable */}
      <div
        style={{
          position: 'absolute', top: 0, left: 0, width: w, height: h, display: 'flex',
          background: `linear-gradient(180deg, ${rgba(c.panel, 0)} 0%, ${rgba(c.panel, 0)} 38%, ${rgba(c.panel, 0.95)} 100%)`,
        }}
      />

      <div style={{ position: 'absolute', top: 48, left: 56, display: 'flex', alignItems: 'center', padding: '12px 26px', borderRadius: 24, background: 'rgba(255,255,255,0.92)' }}>
        <Logo logo={d.logo} ratio={d.logoRatio} height={56} color="#111111" scale={d.logoScale} pill={false} />
      </div>

      {d.badge ? (
        <div style={{ position: 'absolute', top: 56, right: 56, display: 'flex', padding: '10px 34px', borderRadius: 999, background: c.accent, color: c.onAccent, fontSize: 34, fontWeight: 700, boxShadow: '0 12px 30px rgba(0,0,0,0.3)' }}>
          {d.badge}
        </div>
      ) : null}

      <div style={{ position: 'absolute', left: 0, bottom: 0, width: w, display: 'flex', flexDirection: 'column', padding: '0 72px 56px' }}>
        <div style={{ display: 'flex' }}>
          <div style={{ display: 'flex', padding: '8px 26px', borderRadius: 999, background: c.accent, color: c.onAccent, ...hd, fontWeight: 700, letterSpacing: 4, textTransform: 'uppercase' }}>
            {d.headline}
          </div>
        </div>
        <div style={{ display: 'flex', marginTop: 24, ...nm, fontWeight: 700, lineHeight: 1.05 }}>{d.name}</div>
        {d.designation ? <div style={{ display: 'flex', marginTop: 12, ...rl, color: c.accent, fontWeight: 700 }}>{d.designation}</div> : null}
        {d.subline ? <div style={{ display: 'flex', marginTop: 16, maxWidth: 900, ...ms, color: c.sub, lineHeight: 1.4 }}>{d.subline}</div> : null}
        <div style={{ display: 'flex', marginTop: 34 }}>
          <Footer company={d.company} c={c} />
        </div>
      </div>
    </div>
  )
}

export function renderCard(d: CardData): ReactElement {
  switch (d.template) {
    case 'corporate': return Corporate(d)
    case 'sky': return Sky(d)
    case 'ribbon': return Ribbon(d)
    case 'gold': return Gold(d)
    case 'cream': return Cream(d)
    case 'navy': return Navy(d)
    case 'ember': return Ember(d)
    case 'bluesplit': return BlueSplit(d)
    case 'blueframe': return BlueFrame(d)
    case 'bluecard': return BlueCard(d)
    case 'lantern': return Lantern(d)
    case 'bauble': return Bauble(d)
    case 'skyarch': return SkyArch(d)
    case 'skyfade': return SkyFade(d)
    case 'skycircle': return SkyCircle(d)
    case 'skycutout': return SkyCutout(d)
    case 'skypolaroid': return SkyPolaroid(d)
  }
  if (d.layout === 'split') return Split(d)
  if (d.layout === 'poster') return Poster(d)
  return Centered(d)
}