// lib/employee-post/templates.tsx
// Ready-made designs. Fixed colours. Satori: every multi-child div needs display:flex.
import type { ReactElement } from 'react'
import type { CardData } from './render'
import { textStyle } from './fonts'

const SANS = 'Inter'
const SCRIPT = 'Dancing Script'

// Cream template image sizes (fraction of canvas width). Tweak to taste.
const BALLOON_TR_W = 0.32 // top-right   (public/image/temp/balloon/1.png)
const BALLOON_BL_W = 0.48 // bottom-left  (public/image/temp/balloon/2.webp)
const CAKE_W = 0.24 // bottom-right (public/image/temp/cake/2.png)
const CAKE_MAX_H = 0.3 // cake never taller than this fraction of canvas height

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}
const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')

// "3 Years" -> "3rd"
function ordinal(badge: string) {
  const n = parseInt(badge, 10)
  if (!n) return ''
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`
}

const nameSize = (n: string, base: number) => (n.length > 24 ? base - 16 : n.length > 16 ? base - 8 : base)

/* ---------- blocks ---------- */

// The photo fills the whole shape and has its own rounded corners, so it can never
// poke out of a circle/rounded frame. The border is drawn as a ring on top of it.
export function Photo({
  photo, name, size, radius, bw, bc, color, shadow,
}: {
  photo: string | null; name: string; size: number; radius: number; bw: number; bc: string; color: string; shadow?: string
}) {
  const r = Math.min(radius, size / 2)
  const fill = { position: 'absolute' as const, top: 0, left: 0, width: size, height: size }
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        width: size,
        height: size,
        borderRadius: r,
        background: '#CBD5E1',
        // Satori throws on `boxShadow: undefined`, so only add it when there is a value.
        ...(shadow ? { boxShadow: shadow } : {}),
      }}
    >
      {photo ? (
        <img src={photo} width={size} height={size} style={{ ...fill, objectFit: 'cover', borderRadius: r }} />
      ) : (
        <div style={{ ...fill, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.36, fontWeight: 700, color }}>
          {initials(name)}
        </div>
      )}
      {bw > 0 ? <div style={{ ...fill, display: 'flex', borderRadius: r, border: `${bw}px solid ${bc}` }} /> : null}
    </div>
  )
}

function LogoImg({ d, height, maxW = 300, color = '#111111' }: { d: CardData; height: number; maxW?: number; color?: string }) {
  if (!d.logo) {
    return <div style={{ display: 'flex', fontSize: Math.round(34 * d.logoScale), fontWeight: 700, color, letterSpacing: 6 }}>ANTHEM</div>
  }
  const w = Math.min(Math.round(height * d.logoScale * d.logoRatio), Math.round(maxW * d.logoScale))
  return <img src={d.logo} width={w} height={Math.round(w / d.logoRatio)} />
}

function LogoPill({ d, height, maxW = 220 }: { d: CardData; height: number; maxW?: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', background: '#FFFFFF', borderRadius: 22, padding: '10px 22px' }}>
      <LogoImg d={d} height={height} maxW={maxW} />
    </div>
  )
}

/* ---------- 1. Corporate Blue ---------- */

export function Corporate(d: CardData): ReactElement {
  const { w, h, styles } = d
  const blue = '#1E6FBF', navy = '#0F2F5F', pink = '#D63384'
  const big = ordinal(d.badge)
  const P = 420
  const cx = w - 64 - 125

  const sc = textStyle(styles, 'script', 84, SCRIPT)
  const hd = textStyle(styles, 'headline', 50, SANS)
  const nm = textStyle(styles, 'name', nameSize(d.name, 52), SANS)
  const rl = textStyle(styles, 'role', 30, SANS)
  const ms = textStyle(styles, 'message', 30, SANS)

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', background: 'linear-gradient(135deg,#FFFFFF 0%,#E3EBF5 100%)', color: navy, fontFamily: SANS }}>
      <div style={{ position: 'absolute', top: 0, right: 64, width: 250, height: Math.round(h * 0.62), display: 'flex', background: blue, borderRadius: '0 0 125px 125px' }} />
      <div style={{ position: 'absolute', top: 40, right: 64, width: 250, display: 'flex', justifyContent: 'center' }}>
        <LogoPill d={d} height={52} maxW={190} />
      </div>
      <div style={{ position: 'absolute', left: cx - P / 2, top: 190, display: 'flex' }}>
        <Photo photo={d.photo} name={d.name} size={P} radius={P} bw={10} bc="#FFFFFF" color={blue} shadow={`0 0 0 8px ${blue}`} />
      </div>

      <div style={{ position: 'absolute', left: 64, top: 56, width: 570, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', ...sc, fontWeight: 700, color: pink, lineHeight: 1.1 }}>{d.script}</div>
        <div style={{ display: 'flex', marginTop: 6, ...hd, fontWeight: 700, color: blue, textTransform: 'uppercase', lineHeight: 1.1 }}>{d.headline}</div>
        {big ? <div style={{ display: 'flex', fontSize: 180, fontWeight: 700, color: blue, lineHeight: 1.05 }}>{big}</div> : null}
        <div style={{ display: 'flex', marginTop: big ? 6 : 26 }}>
          <div style={{ display: 'flex', padding: '12px 34px', borderRadius: 8, background: navy, color: '#FFFFFF', fontSize: 28, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase' }}>
            {d.label}
          </div>
        </div>
        <div style={{ display: 'flex', marginTop: 30, ...nm, fontWeight: 700, color: blue, textTransform: 'uppercase', lineHeight: 1.1 }}>{d.name}</div>
        {d.designation ? <div style={{ display: 'flex', marginTop: 8, ...rl, color: '#475569' }}>{d.designation}</div> : null}
      </div>

      {d.subline ? (
        <div style={{ position: 'absolute', left: 64, right: 64, bottom: 120, display: 'flex', justifyContent: 'center', textAlign: 'center', ...ms, lineHeight: 1.4, color: '#334155' }}>
          {`“ ${d.subline} ”`}
        </div>
      ) : null}

      <div style={{ position: 'absolute', left: 64, right: 64, bottom: 44, display: 'flex', alignItems: 'center', gap: 22 }}>
        <div style={{ display: 'flex', flex: 1, height: 2, background: '#94A3B8' }} />
        <div style={{ display: 'flex', fontSize: 26, color: navy }}>{d.site}</div>
        <div style={{ display: 'flex', flex: 1, height: 2, background: '#94A3B8' }} />
      </div>
    </div>
  )
}

/* ---------- 2. Confetti Sky ---------- */

const SKY_CONFETTI: [number, number, number, number, string][] = [
  [0.05, 0.1, 22, 20, '#F43F5E'], [0.14, 0.24, 14, 0, '#F59E0B'], [0.9, 0.08, 26, 35, '#3B82F6'], [0.94, 0.22, 16, 0, '#10B981'],
  [0.04, 0.42, 20, 60, '#A855F7'], [0.96, 0.44, 22, 10, '#F43F5E'], [0.07, 0.64, 16, 0, '#10B981'], [0.92, 0.66, 24, 45, '#F59E0B'],
  [0.06, 0.8, 26, 15, '#3B82F6'], [0.2, 0.06, 14, 0, '#10B981'], [0.8, 0.14, 18, 25, '#A855F7'], [0.95, 0.8, 16, 0, '#F43F5E'],
]

export function Sky(d: CardData): ReactElement {
  const { w, h, styles } = d
  const blue = '#0B5CA8', gold = '#D4A937'
  const hs = d.headline.length > 28 ? 40 : d.headline.length > 20 ? 52 : 62

  const sc = textStyle(styles, 'script', 104, SCRIPT)
  const hd = textStyle(styles, 'headline', hs, SANS)
  const nm = textStyle(styles, 'name', nameSize(d.name, 54), SANS)
  const rl = textStyle(styles, 'role', 28, SANS)
  const ms = textStyle(styles, 'message', 28, SANS)

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: `44px 60px ${84 + 24}px`, background: 'linear-gradient(170deg,#D6ECFC 0%,#9ACBF2 100%)', fontFamily: SANS }}>
      <div style={{ position: 'absolute', left: -120, top: 200, width: 460, height: 460, borderRadius: 460, display: 'flex', background: 'radial-gradient(circle, rgba(255,255,255,0.6) 0%, rgba(255,255,255,0) 70%)' }} />
      <div style={{ position: 'absolute', right: -140, top: h * 0.55, width: 480, height: 480, borderRadius: 480, display: 'flex', background: 'radial-gradient(circle, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0) 70%)' }} />
      {SKY_CONFETTI.map(([x, y, s, r, c], i) => (
        <div key={i} style={{ position: 'absolute', left: Math.round(x * w), top: Math.round(y * h), width: s * 0.55, height: s * 1.6, borderRadius: 3, background: c, transform: `rotate(${r}deg)`, display: 'flex' }} />
      ))}

      <div style={{ position: 'absolute', top: 36, left: 40, display: 'flex' }}>
        <LogoPill d={d} height={44} maxW={200} />
      </div>

      <div style={{ display: 'flex', marginTop: 40, ...sc, fontWeight: 700, color: blue, lineHeight: 1.1 }}>{d.script}</div>

      <div style={{ display: 'flex', position: 'relative', width: 440, height: 440, alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ position: 'absolute', width: 300, height: 300, display: 'flex', border: `4px solid ${gold}`, transform: 'rotate(45deg)' }} />
        <div style={{ position: 'absolute', width: 300, height: 300, display: 'flex', border: `3px solid ${rgba(gold, 0.7)}`, transform: 'rotate(15deg)' }} />
        <Photo photo={d.photo} name={d.name} size={340} radius={26} bw={8} bc="#FFFFFF" color={blue} />
      </div>

      <div style={{ display: 'flex', ...nm, fontWeight: 700, color: '#1B1B1B', textAlign: 'center' }}>{d.name}</div>

      <div style={{ display: 'flex', width: 980, justifyContent: 'center', padding: '16px 40px', borderRadius: 6, background: 'linear-gradient(180deg,#0B6BB5 0%,#074C86 100%)', color: '#FFFFFF', ...hd, fontWeight: 700 }}>
        {d.headline}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {d.designation ? <div style={{ display: 'flex', ...rl, fontWeight: 700, color: blue }}>{d.designation}</div> : null}
        {d.subline ? <div style={{ display: 'flex', marginTop: 8, maxWidth: 860, textAlign: 'center', justifyContent: 'center', ...ms, color: '#1F2937', lineHeight: 1.35 }}>{d.subline}</div> : null}
      </div>

      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 84, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 60, background: '#262626', color: '#FFFFFF', fontSize: 28, fontWeight: 700 }}>
        <div style={{ display: 'flex' }}>{d.email}</div>
        <div style={{ display: 'flex', width: 8, height: 8, borderRadius: 8, background: '#5EA8E5' }} />
        <div style={{ display: 'flex' }}>{d.site}</div>
      </div>
    </div>
  )
}

/* ---------- 3. Orange Ribbon ---------- */

export function Ribbon(d: CardData): ReactElement {
  const { w, h, styles } = d
  const navy = '#0F3B6B', orange = '#FDA11D'
  const big = ordinal(d.badge)
  const bandTop = Math.round(h * 0.45)
  const cardTop = Math.round(h * 0.27)
  const hs = d.headline.length > 26 ? 32 : d.headline.length > 18 ? 40 : 48

  const sc = textStyle(styles, 'script', 80, SCRIPT)
  const hd = textStyle(styles, 'headline', hs, SANS)
  const nm = textStyle(styles, 'name', nameSize(d.name, 34), SANS)
  const rl = textStyle(styles, 'role', 24, SANS)
  const ms = textStyle(styles, 'message', 32, SANS)

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', background: 'linear-gradient(170deg,#F2F7FF 0%,#D9E7FF 100%)', fontFamily: SANS }}>
      <div style={{ position: 'absolute', top: 40, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
        <LogoImg d={d} height={90} maxW={320} color={navy} />
      </div>

      <div style={{ position: 'absolute', left: 0, right: 0, top: bandTop - 16, height: 182, display: 'flex', background: orange }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: bandTop, height: 150, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingLeft: 440, background: navy }}>
        <div style={{ display: 'flex', ...hd, fontWeight: 700, color: '#FFFFFF', letterSpacing: 2, textTransform: 'uppercase', textAlign: 'center' }}>{d.headline}</div>
        <div style={{ display: 'flex', gap: 16, marginTop: 14 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} style={{ display: 'flex', width: 16, height: 16, background: orange, transform: 'rotate(45deg)' }} />
          ))}
        </div>
      </div>

      <div style={{ position: 'absolute', left: 500, right: 40, top: Math.round(h * 0.17), display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ display: 'flex', ...sc, fontWeight: 700, color: orange, lineHeight: 1.1 }}>{d.script}</div>
        {big ? <div style={{ display: 'flex', fontSize: 150, fontWeight: 700, color: navy, lineHeight: 1 }}>{big}</div> : null}
      </div>

      <div style={{ position: 'absolute', left: 40, top: cardTop, width: 410, height: 480, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '28px 20px', borderRadius: 14, background: orange, boxShadow: '0 20px 50px rgba(15,59,107,0.25)' }}>
        <Photo photo={d.photo} name={d.name} size={340} radius={0} bw={8} bc="#FFFFFF" color={navy} />
        <div style={{ display: 'flex', marginTop: 18, ...nm, fontWeight: 700, color: '#FFFFFF', textTransform: 'uppercase', textAlign: 'center', justifyContent: 'center' }}>{d.name}</div>
        {d.designation ? <div style={{ display: 'flex', marginTop: 4, ...rl, color: '#FFFFFF' }}>{d.designation}</div> : null}
      </div>

      {d.subline ? (
        <div style={{ position: 'absolute', left: 90, right: 90, top: cardTop + 480 + 36, display: 'flex', justifyContent: 'center', textAlign: 'center', ...ms, lineHeight: 1.4, color: navy }}>{d.subline}</div>
      ) : null}

      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 36, display: 'flex', justifyContent: 'center', fontSize: 26, letterSpacing: 3, color: orange }}>{d.site}</div>
    </div>
  )
}

/* ---------- 4. Black & Gold ---------- */

export function Gold(d: CardData): ReactElement {
  const { w, h, styles } = d
  const gold = '#E5C468', pale = '#F3D98B'
  const hs = d.headline.length > 24 ? 46 : 62

  const sc = textStyle(styles, 'script', 110, SCRIPT)
  const nm = textStyle(styles, 'name', d.name.length > 18 ? 38 : 48, SANS)
  const hd = textStyle(styles, 'headline', hs, SCRIPT)
  const rl = textStyle(styles, 'role', 30, SANS)
  const ms = textStyle(styles, 'message', 27, SANS)

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: '40px 60px 36px', background: '#070707', fontFamily: SANS, color: '#FFFFFF' }}>
      {[[0.1, 0.02, 360], [0.62, 0.0, 420], [0.35, 0.14, 300]].map(([x, y, s], i) => (
        <div key={i} style={{ position: 'absolute', left: x * w - s / 2, top: y * h, width: s, height: s, borderRadius: s, display: 'flex', background: `radial-gradient(circle, ${rgba(gold, 0.2)} 0%, rgba(0,0,0,0) 70%)` }} />
      ))}
      <div style={{ position: 'absolute', left: -240, top: Math.round(h * 0.6), width: 1560, height: 420, borderRadius: 210, display: 'flex', border: `2px solid ${rgba(gold, 0.45)}`, transform: 'rotate(-9deg)' }} />
      <div style={{ position: 'absolute', left: -240, top: Math.round(h * 0.66), width: 1560, height: 420, borderRadius: 210, display: 'flex', border: `2px solid ${rgba(gold, 0.28)}`, transform: 'rotate(-5deg)' }} />

      <div style={{ position: 'absolute', top: 34, left: 38, display: 'flex' }}>
        <LogoPill d={d} height={44} maxW={190} />
      </div>

      <div style={{ display: 'flex', marginTop: 34, ...sc, fontWeight: 700, color: pale, lineHeight: 1.1 }}>{d.script}</div>

      <div style={{ display: 'flex', position: 'relative', width: 420, height: 420, alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ position: 'absolute', width: 420, height: 420, borderRadius: 420, display: 'flex', border: `4px solid ${gold}` }} />
        <Photo photo={d.photo} name={d.name} size={360} radius={360} bw={6} bc={gold} color={gold} />
      </div>

      <div style={{ display: 'flex', marginTop: -22, padding: '12px 64px', borderRadius: 6, background: 'linear-gradient(90deg,#B98F2E 0%,#F3D98B 50%,#B98F2E 100%)', color: '#3A2A06', ...nm, fontWeight: 700, letterSpacing: 4, textTransform: 'uppercase', boxShadow: '0 14px 30px rgba(0,0,0,0.5)' }}>
        {d.name}
      </div>

      <div style={{ display: 'flex', ...hd, fontWeight: 700, color: '#FFFFFF', textAlign: 'center', justifyContent: 'center' }}>{d.headline}</div>
      {d.designation ? <div style={{ display: 'flex', ...rl, letterSpacing: 6, color: gold, textTransform: 'uppercase' }}>{d.designation}</div> : null}
      {d.subline ? <div style={{ display: 'flex', maxWidth: 860, textAlign: 'center', justifyContent: 'center', ...ms, lineHeight: 1.4, color: '#E5E7EB' }}>{d.subline}</div> : null}
      <div style={{ display: 'flex', fontSize: 22, letterSpacing: 4, color: gold }}>{d.site}</div>
    </div>
  )
}

/* ---------- 5. Cream Balloons ---------- */

// Fallback used only when public/image/temp/balloon/* is missing.
function Balloon({ x, y, bw, bh, dark }: { x: number; y: number; bw: number; bh: number; dark: boolean }) {
  const bg = dark ? 'linear-gradient(135deg,#7A4A38 0%,#3B1F16 100%)' : 'linear-gradient(135deg,#FFFFFF 0%,#D9C7B0 100%)'
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: bw, height: bh + 130, display: 'flex' }}>
      <div style={{ position: 'absolute', left: bw / 2, top: bh, width: 2, height: 130, display: 'flex', background: 'rgba(120,90,60,0.45)' }} />
      <div style={{ display: 'flex', width: bw, height: bh, borderRadius: bw, background: bg, boxShadow: '0 10px 20px rgba(74,43,32,0.2)' }} />
    </div>
  )
}

// Small beige single balloon with a curly string (drawn as inline SVG), like in the reference design.
function SmallBalloon({ x, y, size, rot }: { x: number; y: number; size: number; rot: number }) {
  const w = size
  const h = Math.round(size * 1.75)
  return (
    <div style={{ position: 'absolute', left: x, top: y, display: 'flex', width: w, height: h, transform: `rotate(${rot}deg)` }}>
      <svg width={w} height={h} viewBox="0 0 100 175" xmlns="http://www.w3.org/2000/svg">
        <path d="M50 112 C40 128 62 140 50 156 C44 164 52 170 48 175" stroke="#B9A184" stroke-width="2.5" fill="none" />
        <ellipse cx="50" cy="55" rx="42" ry="53" fill="#CDB89C" />
        <ellipse cx="34" cy="34" rx="9" ry="16" fill="#E9DCC8" />
        <path d="M43 105 L57 105 L50 114 Z" fill="#CDB89C" />
      </svg>
    </div>
  )
}

export function Cream(d: CardData): ReactElement {
  const { w, h, styles, balloons, cake, bg } = d
  const brown = '#4A2B20', gold = '#C9A24B'
  const portrait = h > w
  const P = portrait ? 480 : 320

  // "Happy Birthday" -> small "Happy" + big script "Birthday". One word -> big script only.
  const words = d.headline.trim().split(/\s+/).filter(Boolean)
  const bigWord = words.length ? words[words.length - 1] : ''
  const smallPart = words.length > 1 ? words.slice(0, -1).join(' ') : ''
  const bl = bigWord.length
  const k = portrait ? 1 : 0.8
  const bigBase = (bl <= 8 ? 150 : bl <= 11 ? 124 : bl <= 14 ? 100 : 88) * k
  const smallBase = (smallPart.length > 22 ? 40 : portrait ? 56 : 44)

  const hdSmall = textStyle(styles, 'headline', smallBase, SANS)
  const hdBig = textStyle(styles, 'headline', bigBase, SCRIPT)
  const nm = textStyle(styles, 'name', (d.name.length > 18 ? 66 : 84) * (portrait ? 1 : 0.85), SCRIPT)
  const rl = textStyle(styles, 'role', 28, SANS)
  const ms = textStyle(styles, 'message', 30, SANS)

  const trW = Math.round(w * BALLOON_TR_W)
  const blW = Math.round(w * BALLOON_BL_W)

  // Cake (bottom-right): keep inside CAKE_MAX_H of the canvas height.
  let cakeW = 0
  let cakeH = 0
  if (cake) {
    cakeW = Math.round(w * CAKE_W)
    cakeH = Math.round(cakeW / cake.ratio)
    const maxH = Math.round(h * CAKE_MAX_H)
    if (cakeH > maxH) {
      cakeH = maxH
      cakeW = Math.round(cakeH * cake.ratio)
    }
  }

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: portrait ? '175px 60px 44px' : '150px 60px 36px', background: 'linear-gradient(160deg,#FCF4EA 0%,#F1DFCB 55%,#EBD7C0 100%)', fontFamily: SANS, color: brown }}>
      {/* background image (public/image/temp/bg/bg-1.png); soft glow only as a fallback */}
      {bg ? (
        <img src={bg} width={w} height={h} style={{ position: 'absolute', top: 0, left: 0 }} />
      ) : (
        <>
          <div style={{ position: 'absolute', left: -200, top: Math.round(h * 0.25), width: 640, height: 640, borderRadius: 640, display: 'flex', background: 'radial-gradient(circle, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 70%)' }} />
          <div style={{ position: 'absolute', right: -220, top: Math.round(h * 0.5), width: 700, height: 700, borderRadius: 700, display: 'flex', background: 'radial-gradient(circle, rgba(235,200,170,0.45) 0%, rgba(235,200,170,0) 70%)' }} />
        </>
      )}

      {/* small single balloons on the sides */}
      <SmallBalloon x={Math.round(w * 0.11)} y={Math.round(h * 0.37)} size={Math.round(w * 0.085)} rot={-4} />
      <SmallBalloon x={Math.round(w * 0.79)} y={Math.round(h * 0.4)} size={Math.round(w * 0.08)} rot={5} />

      {/* top-right balloons */}
      {balloons.tr ? (
        <img src={balloons.tr.uri} width={trW} height={Math.round(trW / balloons.tr.ratio)} style={{ position: 'absolute', top: 0, right: 0 }} />
      ) : (
        <>
          <Balloon x={w - 250} y={-40} bw={130} bh={165} dark />
          <Balloon x={w - 130} y={-10} bw={110} bh={140} dark={false} />
          <Balloon x={w - 340} y={30} bw={100} bh={128} dark={false} />
        </>
      )}
      {/* bottom-left balloons */}
      {balloons.bl ? (
        <img src={balloons.bl.uri} width={blW} height={Math.round(blW / balloons.bl.ratio)} style={{ position: 'absolute', left: -100, bottom: 0 }} />
      ) : (
        <>
          <Balloon x={10} y={h - 400} bw={104} bh={134} dark />
          <Balloon x={96} y={h - 360} bw={104} bh={134} dark={false} />
          <Balloon x={0} y={h - 280} bw={104} bh={134} dark={false} />
          <Balloon x={90} y={h - 230} bw={104} bh={134} dark />
        </>
      )}
      {/* bottom-right cake (falls back to a gold party hat) */}
      {cake ? (
        <img src={cake.uri} width={cakeW} height={cakeH} style={{ position: 'absolute', right: 22, bottom: 22 }} />
      ) : (
        <div style={{ position: 'absolute', right: 56, bottom: 56, display: 'flex', width: 0, height: 0, borderLeft: '85px solid rgba(0,0,0,0)', borderRight: '85px solid rgba(0,0,0,0)', borderBottom: `210px solid ${gold}` }} />
      )}

      <div style={{ position: 'absolute', top: 30, left: 44, display: 'flex' }}>
        <LogoImg d={d} height={150} maxW={450} color={brown} />
      </div>

      {/* headline: small line + big script word */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {smallPart ? (
          <div style={{ display: 'flex', ...hdSmall, fontWeight: 700, color: brown, lineHeight: 1.1, textAlign: 'center', justifyContent: 'center' }}>{smallPart}</div>
        ) : null}
        <div style={{ display: 'flex', marginTop: smallPart ? -6 : 0, ...hdBig, fontWeight: 700, color: brown, lineHeight: 1.1, textAlign: 'center', justifyContent: 'center' }}>{bigWord}</div>
      </div>

      {/* photo in a brown ring */}
      <div style={{ display: 'flex', width: P + 44, height: P + 44, borderRadius: P + 44, alignItems: 'center', justifyContent: 'center', border: `10px solid ${brown}`, background: '#FCF4EA' }}>
        <Photo photo={d.photo} name={d.name} size={P} radius={P} bw={0} bc="#FCF4EA" color={brown} />
      </div>

      {/* name, role, message */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ display: 'flex', ...nm, fontWeight: 700, color: brown, lineHeight: 1.1, textAlign: 'center', justifyContent: 'center' }}>{d.name}</div>
        {d.designation ? <div style={{ display: 'flex', marginTop: 12, ...rl, letterSpacing: 4, color: '#7A5646', textTransform: 'uppercase' }}>{d.designation}</div> : null}
        {d.subline ? <div style={{ display: 'flex', marginTop: 28, maxWidth: portrait ? 720 : 640, textAlign: 'center', justifyContent: 'center', ...ms, lineHeight: 1.4, color: '#5A4034' }}>{d.subline}</div> : null}
      </div>

      <div style={{ display: 'flex', fontSize: 24, color: brown }}>{d.site}</div>
    </div>
  )
}