// lib/employee-post/templates.tsx
// Ready-made designs. Fixed colours. Satori: every multi-child div needs display:flex.
import type { ReactElement } from 'react'
import type { CardData } from './render'
import { textStyle } from './fonts'

const SANS = 'Inter'
const SCRIPT = 'Dancing Script'
// Reference design me name/designation serif font me hai. Agar fonts.ts me koi serif font
// load karte ho (jaise 'Playfair Display' / 'Libre Baskerville'), to yahan uska naam likh do.
const NAME_FONT = SANS

// Cream template image sizes (fraction of canvas width). Tweak to taste.
const BALLOON_TR_W = 0.32 // top-right   (public/image/temp/balloon/1.png)
// const BALLOON_BL_W = 0.48 // bottom-left  (public/image/temp/balloon/2.webp)
const BALLOON_BL_W = 0.32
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

/* ---------- title helpers: the same words never appear twice ---------- */

const STOP_WORDS = new Set(['the', 'to', 'a', 'an', 'and', 'of', 'on', 'for', 'your', 'you', 'our', 'in', 'with'])
const sigWords = (x: string) =>
  x.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w && !STOP_WORDS.has(w))

// true when headline and big script title share a meaningful word ("Welcome" / "Welcome to the team")
function repeatsScript(d: CardData) {
  const a = sigWords(d.script)
  return sigWords(d.headline).some((w) => a.includes(w))
}

// Line shown with the big title as a separate line (banner / band / sub-title).
// If the headline would repeat the title, the occasion's own tagline is used instead.
function subTitle(d: CardData) {
  const h = d.headline.trim()
  if (!h || repeatsScript(d)) return d.tagline
  return h
}

// Line that continues the big title: "Welcome" + "to the team", "Farewell" + "Best Wishes".
function continuation(d: CardData) {
  const s = d.script.trim()
  const h = d.headline.trim()
  if (!h) return d.tagline
  if (s && h.toLowerCase().startsWith(s.toLowerCase())) {
    const rest = h.slice(s.length).replace(/^[\s,:&–—-]+/, '').trim()
    return rest || d.tagline
  }
  return repeatsScript(d) ? d.tagline : h
}

/* ---------- blocks ---------- */

// The photo fills the whole shape and is clipped by the outer container (overflow hidden +
// borderRadius), so it is always a perfect circle / rounded frame. Border is a ring on top.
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
        overflow: 'hidden',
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

// Ribbon SVG (text ke bina; text neeche letters se curve pe lagta hai)
const RIBBON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="740" height="370" viewBox="0 0 740 370">
<defs>
<linearGradient id="tailBlue" x1="0" y1="0" x2="0.9" y2="0.8"><stop offset="0" stop-color="#07334F"/><stop offset=".48" stop-color="#082F4B"/><stop offset="1" stop-color="#031F35"/></linearGradient>
<linearGradient id="frontBlue" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#062B45"/><stop offset=".24" stop-color="#07334F"/><stop offset=".55" stop-color="#092F49"/><stop offset=".82" stop-color="#062A43"/><stop offset="1" stop-color="#041F34"/></linearGradient>
<linearGradient id="frontShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A3A58" stop-opacity=".28"/><stop offset=".7" stop-color="#001A2B" stop-opacity=".02"/><stop offset="1" stop-color="#001522" stop-opacity=".34"/></linearGradient>
<linearGradient id="curl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B3C59"/><stop offset=".42" stop-color="#031D30"/><stop offset="1" stop-color="#010F1C"/></linearGradient>
</defs>
<path fill="url(#tailBlue)" d="M184 181 C143 190 92 204 46 192 C62 208 86 220 116 227 C101 243 83 258 67 269 C124 266 197 243 260 222 L249 190 C224 185 202 182 184 181 Z"/>
<path fill="url(#tailBlue)" d="M556 181 C597 190 648 204 694 192 C678 208 654 220 624 227 C639 243 657 258 673 269 C616 266 543 243 480 222 L491 190 C516 185 538 182 556 181 Z"/>
<path d="M181 185 C204 187 235 188 258 199 L261 221 C237 211 210 211 184 220 Z" fill="#041D30" opacity=".78"/>
<path d="M559 185 C536 187 505 188 482 199 L479 221 C503 211 530 211 556 220 Z" fill="#041D30" opacity=".78"/>
<path fill="url(#frontBlue)" d="M148 132 C191 105 270 91 370 91 C470 91 549 105 597 132 C598 136 596 142 594 149 L563 210 C560 218 552 222 541 220 C493 207 438 184 370 184 C302 184 247 207 199 220 C188 222 180 218 177 210 L151 149 C148 142 146 136 148 132 Z"/>
<path fill="url(#frontShade)" d="M148 132 C191 105 270 91 370 91 C470 91 549 105 597 132 C598 136 596 142 594 149 L563 210 C560 218 552 222 541 220 C493 207 438 184 370 184 C302 184 247 207 199 220 C188 222 180 218 177 210 L151 149 C148 142 146 136 148 132 Z"/>
<path d="M177 207 C192 198 219 191 244 191 C252 191 258 194 260 200 L261 221 C239 213 211 215 190 220 C181 219 177 214 177 207 Z" fill="url(#curl)"/>
<path d="M563 207 C548 198 521 191 496 191 C488 191 482 194 480 200 L479 221 C501 213 529 215 550 220 C559 219 563 214 563 207 Z" fill="url(#curl)"/>
<path d="M181 214 C198 202 230 195 257 199" fill="none" stroke="#1A526E" stroke-width="1.2" opacity=".72"/>
<path d="M559 214 C542 202 510 195 483 199" fill="none" stroke="#1A526E" stroke-width="1.2" opacity=".72"/>
<path d="M182 215 C205 224 237 214 260 221" fill="none" stroke="#010F1B" stroke-width="1.4" opacity=".9"/>
<path d="M558 215 C535 224 503 214 480 221" fill="none" stroke="#010F1B" stroke-width="1.4" opacity=".9"/>
</svg>`
const RIBBON_URI = `data:image/svg+xml;utf8,${encodeURIComponent(RIBBON_SVG)}`

// Inter Bold ke hisaab se approx letter width (em me)
const CHAR_W: Record<string, number> = {
  ' ': 0.28, A: 0.72, B: 0.70, C: 0.74, D: 0.78, E: 0.64, F: 0.62, G: 0.80, H: 0.78, I: 0.30, J: 0.56, K: 0.72, L: 0.60,
  M: 0.90, N: 0.78, O: 0.80, P: 0.68, Q: 0.80, R: 0.70, S: 0.66, T: 0.66, U: 0.76, V: 0.72, W: 1.02, X: 0.70, Y: 0.70, Z: 0.66,
}
const charW = (c: string) => CHAR_W[c] ?? 0.7

export function Corporate(d: CardData): ReactElement {
  const { w, h, styles } = d
  const blue = '#1673C8', navy = '#0F3B6B', sky = '#1E9BE8', pink = '#D6247F'

  // Design 736x736 space me bana hai, canvas ke hisaab se scale hota hai
  const s = w / 736
  const u = (n: number) => Math.round(n * s)
  const oy = Math.max(0, Math.round((h - 736 * s) / 2))

  const num = d.badge ? ordinal(d.badge).match(/^(\d+)(\D+)$/) : null
  // The ribbon already says e.g. "WORK ANNIVERSARY", so the top word never repeats it ("Work Anniversary" -> "Happy")
  const labelEsc = (d.label || '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const top =
    (labelEsc ? d.headline.replace(new RegExp(labelEsc, 'i'), '') : d.headline)
      .replace(/^[\s,&:–—-]+|[\s,&:–—-]+$/g, '')
      .trim() || 'Happy'
  const small = num ? top : ''
  const script = /[!.?]$/.test(d.script) ? d.script : `${d.script}!`

  const sc = textStyle(styles, 'script', u(d.script.length > 16 ? 58 : 72), SCRIPT)
  const hd = textStyle(styles, 'headline', u(40), SANS)
  const hdBig = textStyle(styles, 'headline', u(top.length > 16 ? 46 : 62), SANS)
  const nm = textStyle(styles, 'name', u(d.name.length > 22 ? 32 : 40), NAME_FONT)
  const rl = textStyle(styles, 'role', u(23), NAME_FONT)
  const ms = textStyle(styles, 'message', u(21), SANS)

  // ----- Big number: digit ka neeche ka hissa ribbon ke peeche jaata hai (reference jaisa) -----
  const single = num ? num[1].length === 1 : true
  const fsNum = single ? 150 : 115 // design px
  const sufSize = 40
  const numTop = Math.round(316 - 0.864 * fsNum) // baseline y=316: ribbon ke piche, par zyada visible
  const sufMt = Math.round(0.137 * (fsNum - sufSize)) // suffix ka top digit ke top se align

  // ----- Ribbon -----
  // SVG (740x370 units) ko RK scale par stage me rakha hai
  const RK = 0.51
  const rk = RK * s
  const rLeft = u(17)
  const rTop = u(240)
  const label = (d.label || '').toUpperCase()
  const chars = label.split('')
  const totalW = chars.reduce((a, c) => a + charW(c), 0) || 1
  const unit = 355 / totalW // svg units per em-width
  const fs = Math.min(31, unit) // svg units

  // Same curve as the reference SVG textPath: M190 164 Q370 119 550 164
  const P0 = [190, 164], P1 = [370, 119], P2 = [550, 164]
  const bez = (t: number) => {
    const m = 1 - t
    return {
      x: m * m * P0[0] + 2 * m * t * P1[0] + t * t * P2[0],
      y: m * m * P0[1] + 2 * m * t * P1[1] + t * t * P2[1],
      dx: 2 * m * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0]),
      dy: 2 * m * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1]),
    }
  }
  const tbl: { t: number; s: number }[] = []
  let arc = 0
  let prevPt = bez(0)
  for (let i = 0; i <= 240; i++) {
    const t = i / 240
    const p = bez(t)
    if (i > 0) arc += Math.hypot(p.x - prevPt.x, p.y - prevPt.y)
    tbl.push({ t, s: arc })
    prevPt = p
  }
  const atArc = (sPos: number) => {
    let i = 1
    while (i < tbl.length - 1 && tbl[i].s < sPos) i++
    const a = tbl[i - 1], b = tbl[i]
    const t = a.t + (b.t - a.t) * ((sPos - a.s) / ((b.s - a.s) || 1))
    const p = bez(t)
    return { x: p.x, y: p.y, deg: (Math.atan2(p.dy, p.dx) * 180) / Math.PI }
  }
  let acc = 0
  const ribbonLetters = chars.map((ch) => {
    const wd = charW(ch) * unit
    const sc0 = arc / 2 - 355 / 2 + acc + wd / 2 // text 355 wide, curve ke center me
    acc += wd
    return { ch, ...atArc(sc0) }
  })

  const quote = { fontSize: u(60), fontWeight: 700, color: navy, lineHeight: 1 }

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', overflow: 'hidden', background: 'linear-gradient(135deg,#FFFFFF 0%,#EDF1F7 100%)', color: navy, fontFamily: SANS }}>
      {/* background diagonal bands */}
      <div style={{ position: 'absolute', left: u(-120), top: oy + u(60), width: u(560), height: u(130), display: 'flex', background: 'rgba(205,216,232,0.45)', transform: 'rotate(-35deg)' }} />
      <div style={{ position: 'absolute', left: u(60), top: oy + u(210), width: u(560), height: u(90), display: 'flex', background: 'rgba(214,224,238,0.40)', transform: 'rotate(-35deg)' }} />
      <div style={{ position: 'absolute', left: u(190), top: oy + u(330), width: u(520), height: u(110), display: 'flex', background: 'rgba(222,230,242,0.45)', transform: 'rotate(-35deg)' }} />

      {/* bottom waves */}
      <div style={{ position: 'absolute', left: 0, bottom: 0, display: 'flex' }}>
        <svg width={w} height={u(170)} viewBox="0 0 736 170" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0 78 C120 30 220 34 330 78 C440 122 560 120 736 58 L736 170 L0 170 Z" fill="#C9DCEB" />
          <path d="M0 112 C150 68 260 92 380 118 C500 144 620 132 736 100 L736 170 L0 170 Z" fill="#E1ECF5" />
        </svg>
      </div>
      {/* bottom-right outline circle */}
      <div style={{ position: 'absolute', right: u(-70), bottom: u(-45), width: u(190), height: u(190), borderRadius: u(190), display: 'flex', border: `${Math.max(2, u(3))}px solid ${sky}` }} />
      {/* bottom-left dotted column */}
      <div style={{ position: 'absolute', left: u(14), bottom: u(36), display: 'flex', flexDirection: 'column', gap: u(8) }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{ display: 'flex', width: u(4), height: u(4), borderRadius: u(4), background: sky }} />
        ))}
      </div>

      {/* right blue pillar */}
      <div style={{ position: 'absolute', left: u(555), top: 0, width: u(163), height: oy + u(480), display: 'flex', background: 'linear-gradient(180deg,#1E7FD0 0%,#1665B2 100%)', borderRadius: `0 0 ${u(82)}px ${u(82)}px` }} />

      {/* stage */}
      <div style={{ position: 'absolute', left: 0, top: oy, width: w, height: u(736), display: 'flex' }}>
        {/* dotted column */}
        <div style={{ position: 'absolute', left: u(507), top: u(45), display: 'flex', flexDirection: 'column', gap: u(9) }}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} style={{ display: 'flex', width: u(5), height: u(5), borderRadius: u(5), background: sky }} />
          ))}
        </div>

        {/* logo (pillar ke upar, bada) */}
        <div style={{ position: 'absolute', left: u(555), top: u(26), width: u(163), display: 'flex', justifyContent: 'center' }}>
          <LogoImg d={d} height={u(72)} maxW={u(140)} color="#FFFFFF" />
        </div>

        {/* script title */}
        <div style={{ position: 'absolute', left: u(40), top: u(46), width: u(480), display: 'flex', ...sc, fontWeight: 700, color: pink, lineHeight: 1.1 }}>{script}</div>

        {/* HAPPY + big ordinal (ya sirf headline agar badge nahi hai) */}
        {num ? (
          <>
            <div style={{ position: 'absolute', left: u(40), top: u(140), width: u(330), display: 'flex', justifyContent: 'center', ...hd, fontWeight: 700, color: blue, textTransform: 'uppercase', letterSpacing: u(2), lineHeight: 1.1 }}>{small}</div>
            <div style={{ position: 'absolute', left: u(40), top: u(numTop), width: u(330), display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', fontSize: u(fsNum), fontWeight: 700, color: blue, lineHeight: 1, textShadow: `0 ${u(8)}px ${u(14)}px rgba(15,59,107,0.28)` }}>{num[1]}</div>
              <div style={{ display: 'flex', marginTop: u(sufMt), marginLeft: u(8), fontSize: u(sufSize), fontWeight: 700, color: blue, lineHeight: 1 }}>{num[2]}</div>
            </div>
          </>
        ) : (
          <div style={{ position: 'absolute', left: u(40), top: u(170), width: u(400), display: 'flex', justifyContent: 'center', textAlign: 'center', ...hdBig, fontWeight: 700, color: blue, textTransform: 'uppercase', lineHeight: 1.1 }}>{top}</div>
        )}

        {/* ribbon (number ke upar) */}
        <img src={RIBBON_URI} width={u(Math.round(740 * RK))} height={u(Math.round(370 * RK))} style={{ position: 'absolute', left: rLeft, top: rTop }} />
        {ribbonLetters.map((l, i) =>
          l.ch === ' ' ? null : (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: rLeft + l.x * rk - fs * rk * 0.9,
                top: rTop + l.y * rk - fs * rk * 0.864,
                width: fs * rk * 1.8,
                height: fs * rk,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'flex-start',
                fontSize: fs * rk,
                lineHeight: 1,
                fontWeight: 700,
                color: '#FFFFFF',
                transform: `rotate(${l.deg}deg)`,
                transformOrigin: '50% 86.4%',
              }}
            >
              {l.ch}
            </div>
          )
        )}

        {/* photo: outer faint ring + light-blue ring + glow + white gap */}
        <div style={{ position: 'absolute', left: u(378), top: u(131), width: u(324), height: u(324), borderRadius: u(324), display: 'flex', border: `${Math.max(2, u(2))}px solid ${rgba(sky, 0.35)}` }} />
        <div style={{ position: 'absolute', left: u(390), top: u(143), width: u(300), height: u(300), borderRadius: u(300), display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#FFFFFF', border: `${Math.max(5, u(7))}px solid ${sky}`, boxShadow: `0 0 ${u(26)}px rgba(30,155,232,0.6)` }}>
          <Photo photo={d.photo} name={d.name} size={u(262)} radius={u(262)} bw={0} bc="#FFFFFF" color={blue} />
        </div>

        {/* name + designation */}
        <div style={{ position: 'absolute', left: u(15), top: u(420), width: u(385), display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', textAlign: 'center', ...nm, fontWeight: 700, color: blue, textTransform: 'uppercase', lineHeight: 1.1, letterSpacing: u(1) }}>{d.name}</div>
          {d.designation ? <div style={{ display: 'flex', justifyContent: 'center', textAlign: 'center', marginTop: u(8), ...rl, color: '#334155' }}>{`(${d.designation})`}</div> : null}
        </div>

        {/* message: quote marks text ke corners par (text ke saath move karte hain) */}
        {d.subline ? (
          <div style={{ position: 'absolute', left: u(30), top: u(520), width: u(676), height: u(140), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ position: 'relative', display: 'flex', maxWidth: u(690), padding: `${u(6)}px ${u(44)}px` }}>
              <div style={{ position: 'absolute', left: 0, top: u(-14), display: 'flex', ...quote }}>{'“'}</div>
              <div style={{ display: 'flex', justifyContent: 'center', textAlign: 'center', ...ms, lineHeight: 1.35, color: '#475569' }}>{d.subline}</div>
              <div style={{ position: 'absolute', right: 0, bottom: u(-34), display: 'flex', ...quote }}>{'”'}</div>
            </div>
          </div>
        ) : null}
      </div>

      {/* site */}
      <div style={{ position: 'absolute', left: u(110), width: u(516), bottom: u(24), display: 'flex', alignItems: 'center', gap: u(16) }}>
        <div style={{ display: 'flex', flex: 1, height: 2, background: '#94A3B8' }} />
        <div style={{ display: 'flex', fontSize: u(22), color: '#334155' }}>{d.site}</div>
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
  const banner = subTitle(d)
  const hs = banner.length > 28 ? 40 : banner.length > 20 ? 52 : 62

  const sc = textStyle(styles, 'script', 104, SCRIPT)
  const hd = textStyle(styles, 'headline', hs, SANS)
  const nm = textStyle(styles, 'name', nameSize(d.name, 54), SANS)
  const rl = textStyle(styles, 'role', 28, SANS)
  const ms = textStyle(styles, 'message', d.subline.length > 100 ? 23 : 28, SANS)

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
        {banner}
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
// templates.tsx me purana "3. Orange Ribbon" section poora hata kar ye paste karo.

// 5 gold stars (aapka diya hua SVG)
const STARS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="90" viewBox="0 0 360 90">
<defs>
<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#FFE98A"/><stop offset=".5" stop-color="#F0B323"/><stop offset="1" stop-color="#A95005"/>
</linearGradient>
<g id="star"><g transform="scale(1 .85)">
<path d="M35 0 L45 27 L70 29 L50 46 L56 82 L35 62 L13 82 L20 46 L0 29 L26 27 Z" fill="url(#gold)" stroke="#A85A05" stroke-width="1"/>
<path d="M35 42 L35 0 L26 27 L0 29 Z" fill="#FFF0A0"/>
<path d="M35 42 L35 0 L45 27 L70 29 Z" fill="#E9A51B"/>
<path d="M35 42 L0 29 L20 46 L13 82 Z" fill="#C97809"/>
<path d="M35 42 L70 29 L50 46 L56 82 Z" fill="#F6C13D"/>
<path d="M35 42 L13 82 L35 62 Z" fill="#9E4A04"/>
<path d="M35 42 L35 62 L56 82 Z" fill="#D78A0B"/>
<path d="M35 42 L20 46 L35 62 Z" fill="#EAA51A"/>
<path d="M35 42 L50 46 L35 62 Z" fill="#B96706"/>
<path d="M35 42 L26 27 L45 27 Z" fill="#FFD94F"/>
</g></g>
</defs>
<use href="#star" transform="translate(10 10) scale(.96)"/>
<use href="#star" transform="translate(77 10) scale(.98)"/>
<use href="#star" transform="translate(140 6) scale(1.06)"/>
<use href="#star" transform="translate(207 10) scale(.98)"/>
<use href="#star" transform="translate(274 10) scale(.96)"/>
</svg>`

// Orange Ribbon: top ke liye bahut halka cute decor (circles, sparkles, dots)
const RIBBON_TOP_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="460" viewBox="0 0 1080 460">
<g fill-opacity=".35">
<rect x="520" y="40" width="12" height="26" rx="4" fill="#FDA11D" transform="rotate(25 526 53)"/>
<rect x="700" y="100" width="12" height="26" rx="4" fill="#F43F5E" transform="rotate(-30 706 113)"/>
<rect x="880" y="40" width="12" height="26" rx="4" fill="#3B82F6" transform="rotate(40 886 53)"/>
<rect x="1000" y="170" width="12" height="26" rx="4" fill="#10B981" transform="rotate(-20 1006 183)"/>
<rect x="400" y="170" width="12" height="26" rx="4" fill="#A855F7" transform="rotate(15 406 183)"/>
<rect x="780" y="220" width="12" height="26" rx="4" fill="#FDA11D" transform="rotate(-45 786 233)"/>
<circle cx="610" cy="170" r="7" fill="#3B82F6"/><circle cx="960" cy="90" r="8" fill="#FDA11D"/>
<circle cx="450" cy="50" r="6" fill="#F43F5E"/><circle cx="1040" cy="40" r="7" fill="#A855F7"/>
<circle cx="860" cy="170" r="6" fill="#10B981"/><circle cx="300" cy="230" r="6" fill="#FDA11D"/>
</g>
<path d="M560 150 q12 -14 24 0 t24 0" fill="none" stroke="#FDA11D" stroke-opacity=".3" stroke-width="3" stroke-linecap="round"/>
<path d="M900 230 q12 -14 24 0 t24 0" fill="none" stroke="#1E7FD0" stroke-opacity=".25" stroke-width="3" stroke-linecap="round"/>
</svg>`

const RIBBON_TOP_URI = `data:image/svg+xml;utf8,${encodeURIComponent(RIBBON_TOP_SVG)}`

const STARS_URI = `data:image/svg+xml;utf8,${encodeURIComponent(STARS_SVG)}`

export function Ribbon(d: CardData): ReactElement {
  const { w, h, styles, balloons } = d
  const navy = '#0F3B6B', orange = '#FDA11D'
  const big = ordinal(d.badge)

  // 1080 x 1080 design, portrait me beech me aata hai
  const s = w / 1080
  const u = (n: number) => Math.round(n * s)
  const oy = Math.max(0, Math.round((h - w) / 2))

  // "Happy Work Anniversary" -> "Work Anniversary"
  const headline = subTitle(d).replace(/^\s*happy\s+(?=work\s+anniversary)/i, '')

  const hs = headline.length > 22 ? 32 : headline.length > 17 ? 38 : 46
  const sc = textStyle(styles, 'script', u(d.script.length > 15 ? 92 : 104), SCRIPT)
  const hd = textStyle(styles, 'headline', u(hs), SANS)
  const nm = textStyle(styles, 'name', u(d.name.length > 22 ? 24 : d.name.length > 16 ? 28 : 34), SANS)
  const rl = textStyle(styles, 'role', u(22), SANS)
  const ms = textStyle(styles, 'message', u(31), SANS)

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', overflow: 'hidden', background: 'linear-gradient(170deg,#F4F9FF 0%,#DDEBFF 100%)', fontFamily: SANS }}>
      {/* halka top decor */}
      <img src={RIBBON_TOP_URI} width={w} height={Math.round(w * 460 / 1080)} style={{ position: 'absolute', top: 0, left: 0 }} />

      {/* logo (top-left) */}
      <div style={{ position: 'absolute', top: u(48), left: u(48), display: 'flex' }}>
        <LogoImg d={d} height={u(130)} maxW={u(340)} color={navy} />
      </div>

      {/* navy band */}
      <div style={{ position: 'absolute', left: 0, top: oy + u(468), width: w, height: u(142), display: 'flex', background: navy }} />

      {/* congratulations + 1st / 3rd */}
      <div style={{ position: 'absolute', left: u(465), top: oy + u(188), width: u(600), display: 'flex', justifyContent: 'center', ...sc, fontWeight: 400, color: orange, lineHeight: 1.2 }}>
        {d.script}
      </div>
      {big ? (
        <div style={{ position: 'absolute', left: u(465), top: oy + u(300), width: u(600), display: 'flex', justifyContent: 'center', fontSize: u(125), fontWeight: 700, color: navy, lineHeight: 1, letterSpacing: u(-3) }}>
          {big}
        </div>
      ) : null}

      {/* headline + stars */}
      <div style={{ position: 'absolute', left: u(452), top: oy + u(468), width: u(600), height: u(142), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', textAlign: 'center', ...hd, fontWeight: 700, color: '#FFFFFF', textTransform: 'uppercase', lineHeight: 1.1 }}>
          {headline}
        </div>
        <img src={STARS_URI} width={u(248)} height={u(62)} style={{ marginTop: u(8) }} />
      </div>

      {/* photo card */}
      <div style={{ position: 'absolute', left: u(40), top: oy + u(290), width: u(402), height: u(472), display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: u(30), borderRadius: u(10), background: orange, boxShadow: `0 ${u(18)}px ${u(40)}px rgba(15,59,107,0.22)` }}>
        <Photo photo={d.photo} name={d.name} size={u(344)} radius={0} bw={u(7)} bc="#FFFFFF" color={navy} />
        <div style={{ display: 'flex', justifyContent: 'center', textAlign: 'center', marginTop: u(14), ...nm, fontWeight: 700, color: '#FFFFFF', textTransform: 'uppercase', lineHeight: 1.2 }}>
          {d.name}
        </div>
        {d.designation ? <div style={{ display: 'flex', marginTop: u(4), ...rl, color: '#FFFFFF' }}>{d.designation}</div> : null}
      </div>

      {/* card ke kone wala balloon */}
      {balloons.tr ? (
        <img src={balloons.tr.uri} width={u(105)} height={Math.round(u(105) / balloons.tr.ratio)} style={{ position: 'absolute', left: u(382), top: oy + u(528), transform: 'rotate(10deg)' }} />
      ) : null}

      {/* message */}
      {d.subline ? (
        <div style={{ position: 'absolute', left: u(110), top: oy + u(798), width: u(860), display: 'flex', justifyContent: 'center', textAlign: 'center', ...ms, lineHeight: 1.4, color: navy }}>
          {d.subline}
        </div>
      ) : null}

      {/* footer */}
      <div style={{ position: 'absolute', left: 0, bottom: 0, width: w, height: u(80), display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingLeft: u(48), paddingRight: u(48), background: navy, borderTop: `${u(6)}px solid ${orange}`, fontSize: u(26), color: '#FFFFFF' }}>
        <div style={{ display: 'flex' }}>info@antheminfotech.com</div>
        <div style={{ display: 'flex' }}>https://www.antheminfotech.com</div>
      </div>
    </div>
  )
}

/* ---------- 4. Black & Gold ---------- */

export function Gold(d: CardData): ReactElement {
  const { w, h, styles } = d
  const { u, oy, H } = frame(d)
  const gold = '#E5C468', pale = '#F6DE97', dark = '#2B1F04'
  const tag = subTitle(d)
  const P = 340
  const cy = oy + 465 // photo ka center (design px)

  // sunburst rays
  const rays = Array.from({ length: 28 }, (_, i) => {
    const a = (i * Math.PI * 2) / 28
    const p = (ang: number) => `${540 + Math.cos(ang) * 620},${cy + Math.sin(ang) * 620}`
    return `<polygon points="540,${cy} ${p(a)} ${p(a + 0.07)}" fill="#E5C468" fill-opacity="0.07"/>`
  }).join('')

  // gold confetti (sides par)
  const confetti = Array.from({ length: 70 }, (_, i) => {
    const x = i % 2 ? 50 + ((i * 37) % 230) : 800 + ((i * 53) % 230)
    const y = 60 + ((i * 149) % (H - 140))
    return i % 3
      ? `<circle cx="${x}" cy="${y}" r="${2 + (i % 4)}" fill="#F6DE97" fill-opacity="0.7"/>`
      : `<rect x="${x}" y="${y}" width="7" height="18" rx="3" fill="#D4A937" transform="rotate(${(i * 41) % 180} ${x} ${y})"/>`
  }).join('')

  const balloon = (x: number, y: number, r: number) =>
    `<path d="M${x} ${y + r * 1.25} q -24 60 0 115 t 0 115" fill="none" stroke="#C9A24B" stroke-width="2"/>
     <ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.22}" fill="url(#b)"/>
     <path d="M${x - 9} ${y + r * 1.34} L${x} ${y + r * 1.18} L${x + 9} ${y + r * 1.34} Z" fill="#B98F2E"/>`

  const corner = (x: number, y: number, sx: number, sy: number) =>
    `<path transform="translate(${x} ${y}) scale(${sx} ${sy})" d="M0 90 V0 H90 M16 66 V16 H66" fill="none" stroke="#E5C468" stroke-width="4"/>`

  const bgUri = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${H}" viewBox="0 0 1080 ${H}">
<defs>
<radialGradient id="g" cx="540" cy="${cy}" r="700" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3A2B0A"/><stop offset="0.55" stop-color="#14100A"/><stop offset="1" stop-color="#050505"/></radialGradient>
<radialGradient id="b" cx="0.35" cy="0.3" r="0.75"><stop offset="0" stop-color="#FFF1BC"/><stop offset="0.45" stop-color="#D4A937"/><stop offset="1" stop-color="#6E4F0E"/></radialGradient>
</defs>
<rect width="1080" height="${H}" fill="url(#g)"/>
${rays}${confetti}
${balloon(128, oy + 390, 66)}${balloon(212, oy + 540, 44)}${balloon(952, oy + 390, 66)}${balloon(868, oy + 540, 44)}
${corner(28, 28, 1, 1)}${corner(1052, 28, -1, 1)}${corner(28, H - 28, 1, -1)}${corner(1052, H - 28, -1, -1)}
</svg>`)

  const sc = textStyle(styles, 'script', u(Math.min(128, Math.floor(880 / (Math.max(1, d.script.length) * 0.48)))), SCRIPT)
  const nm = textStyle(styles, 'name', u(fit(d.name, 50, 660)), SANS)
  const hd = textStyle(styles, 'headline', u(tag.length > 24 ? 44 : 54), SCRIPT)
  const rl = textStyle(styles, 'role', u(25), SANS)
  const ms = textStyle(styles, 'message', u(d.subline.length > 130 ? 23 : 26), SANS)

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', overflow: 'hidden', background: '#070707', fontFamily: SANS, color: '#FFFFFF' }}>
      <img src={bgUri} width={w} height={h} style={{ position: 'absolute', top: 0, left: 0 }} />

      <div style={{ position: 'absolute', left: 0, top: u(46), width: w, display: 'flex', justifyContent: 'center' }}>
        <LogoPill d={d} height={u(44)} maxW={u(200)} />
      </div>

      <div style={{ position: 'absolute', left: u(80), top: oy + u(135), width: u(920), height: u(865), display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <div style={{ display: 'flex', ...sc, fontWeight: 700, color: pale, lineHeight: 1.1, textShadow: `0 0 ${u(30)}px ${rgba(gold, 0.55)}` }}>{d.script}</div>

        <div style={{ position: 'relative', display: 'flex', width: u(P + 40), height: u(P + 40), marginTop: u(5), alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: u(P + 40), height: u(P + 40), borderRadius: u(P + 40), display: 'flex', border: `${u(3)}px solid ${gold}` }} />
          <Photo photo={d.photo} name={d.name} size={u(P)} radius={u(P)} bw={u(10)} bc={gold} color={gold} shadow={`0 0 ${u(70)}px ${rgba(gold, 0.6)}`} />
        </div>

        <div style={{ display: 'flex', marginTop: u(-24), padding: `${u(12)}px ${u(56)}px`, borderRadius: u(50), border: `${u(3)}px solid #FFF1BC`, background: 'linear-gradient(90deg,#B98F2E 0%,#FBE7A6 50%,#B98F2E 100%)', color: dark, ...nm, fontWeight: 700, letterSpacing: u(3), textTransform: 'uppercase', boxShadow: `0 ${u(12)}px ${u(28)}px rgba(0,0,0,0.65)` }}>{d.name}</div>

        {d.designation ? <div style={{ display: 'flex', marginTop: u(16), ...rl, fontWeight: 700, letterSpacing: u(7), color: gold, textTransform: 'uppercase' }}>{d.designation}</div> : null}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: u(10), ...hd, fontWeight: 700, color: '#FFFFFF' }}>{tag}</div>
        {d.subline ? <div style={{ display: 'flex', justifyContent: 'center', marginTop: u(10), maxWidth: u(740), ...ms, lineHeight: 1.4, color: '#F1EAD8' }}>{d.subline}</div> : null}
      </div>

      <div style={{ position: 'absolute', left: 0, bottom: u(48), width: w, display: 'flex', justifyContent: 'center', fontSize: u(22), letterSpacing: u(4), color: gold }}>{d.site}</div>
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
  const ms = textStyle(styles, 'message', d.subline.length > 110 ? 25 : 30, SANS)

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

/* ---------- 6. Navy Celebration ---------- */
// Background: public/image/temp/bg/bg-2.jpg. Birthday + Marriage Anniversary.

export function Navy(d: CardData): ReactElement {
  const { w, h, styles, bg } = d
  const gold = '#E5C468', pale = '#F3D98B', navy = '#0A1840'

  // Design 1080 wide me bana hai. Portrait me content beech me aata hai.
  const s = w / 1080
  const u = (n: number) => Math.round(n * s)
  const oy = Math.max(0, Math.round((h - w) / 2))

  // Script title: har word alag line me (left zone me fit hone ke liye)
  const words = d.script.trim().split(/\s+/).filter(Boolean)
  const longest = Math.max(...words.map((x) => x.length), 1)
  const scriptSize = Math.max(70, Math.min(150, Math.floor(520 / (longest * 0.5))))

  const sub = subTitle(d)
  const showHeadline = !!sub

  // Badge "25 Years" -> medal: 25 / YEARS
  const bm = d.badge ? d.badge.trim().match(/^(\d+)\s*(.*)$/) : null

  const sc = textStyle(styles, 'script', u(scriptSize), SCRIPT)
  const hd = textStyle(styles, 'headline', u(sub.length > 22 ? 22 : sub.length > 16 ? 26 : 32), SANS)
  const nm = textStyle(styles, 'name', u(d.name.length > 24 ? 44 : d.name.length > 16 ? 54 : 64), SANS)
  const rl = textStyle(styles, 'role', u(26), SANS)
  const msLen = d.subline.length
  const ms = textStyle(styles, 'message', u(msLen > 150 ? 25 : msLen > 100 ? 27 : 30), SANS)

  const P = 410 // photo ring size (design px)
  const photoLeft = 64
  const photoTop = 530

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', overflow: 'hidden', background: `linear-gradient(160deg,${navy} 0%,#142B6B 100%)`, fontFamily: SANS, color: '#FFFFFF' }}>
      {/* background image (public/image/temp/bg/bg-2.jpg) */}
      {bg ? <img src={bg} width={w} height={h} style={{ position: 'absolute', top: 0, left: 0 }} /> : null}

      {/* dark overlay: background image ki visibility kam karta hai, text saaf dikhta hai */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, display: 'flex', background: 'linear-gradient(90deg, rgba(5,12,36,0.72) 0%, rgba(5,12,36,0.58) 55%, rgba(5,12,36,0.42) 100%)' }} />

      {/* logo */}
      <div style={{ position: 'absolute', top: u(48), left: u(56), display: 'flex' }}>
        <LogoPill d={d} height={u(52)} maxW={u(220)} />
      </div>

      {/* script title + headline */}
      <div style={{ position: 'absolute', left: u(64), top: oy + u(150), width: u(540), display: 'flex', flexDirection: 'column' }}>
        {words.map((wd, i) => (
          <div key={i} style={{ display: 'flex', ...sc, fontWeight: 700, color: '#FFE9A8', lineHeight: 1.05, textShadow: `0 ${u(3)}px ${u(14)}px rgba(0,0,0,0.65), 0 0 ${u(30)}px ${rgba(gold, 0.35)}` }}>
            {wd}
          </div>
        ))}
        {showHeadline ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: u(16), marginTop: u(22) }}>
            <div style={{ display: 'flex', width: u(56), height: 3, background: gold }} />
            <div style={{ display: 'flex', ...hd, fontWeight: 700, letterSpacing: u(sub.length > 16 ? 3 : 5), textTransform: 'uppercase', color: '#FFFFFF' }}>{sub}</div>
          </div>
        ) : null}
      </div>

      {/* photo: thin outer ring + gold ring + glow */}
      <div style={{ position: 'absolute', left: u(photoLeft), top: oy + u(photoTop), width: u(P), height: u(P), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: u(P), height: u(P), borderRadius: u(P), display: 'flex', border: `${Math.max(2, u(3))}px solid ${rgba(gold, 0.55)}` }} />
        <div style={{ display: 'flex', borderRadius: u(364), boxShadow: `0 0 ${u(44)}px ${rgba(gold, 0.35)}` }}>
          <Photo photo={d.photo} name={d.name} size={u(364)} radius={u(364)} bw={u(8)} bc={gold} color={gold} />
        </div>
      </div>

      {/* years medal (bottom-right of the photo) */}
      {d.badge ? (
        bm ? (
          <div style={{ position: 'absolute', left: u(photoLeft + P - 128), top: oy + u(photoTop + P - 128), width: u(128), height: u(128), borderRadius: u(128), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#F7E3A1 0%,#E5C468 50%,#B98F2E 100%)', border: `${u(4)}px solid ${navy}`, boxShadow: `0 ${u(10)}px ${u(24)}px rgba(0,0,0,0.45)` }}>
            <div style={{ display: 'flex', fontSize: u(bm[1].length > 2 ? 38 : 50), fontWeight: 700, color: navy, lineHeight: 1 }}>{bm[1]}</div>
            <div style={{ display: 'flex', fontSize: u(17), fontWeight: 700, color: navy, letterSpacing: u(2), textTransform: 'uppercase', marginTop: u(2) }}>{bm[2] || 'Years'}</div>
          </div>
        ) : (
          <div style={{ position: 'absolute', left: u(photoLeft + 40), top: oy + u(photoTop + P - 40), display: 'flex', padding: `${u(8)}px ${u(26)}px`, borderRadius: u(40), background: gold, color: navy, fontSize: u(26), fontWeight: 700 }}>{d.badge}</div>
        )
      ) : null}

      {/* name, designation, message */}
      <div style={{ position: 'absolute', left: u(510), top: oy + u(500), width: u(520), height: u(450), display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ display: 'flex', ...nm, fontWeight: 700, color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: u(2), lineHeight: 1.1, textShadow: `0 ${u(3)}px ${u(14)}px rgba(0,0,0,0.7)` }}>{d.name}</div>
        <div style={{ display: 'flex', width: u(90), height: 3, background: gold, marginTop: u(16) }} />
        {d.designation ? (
          <div style={{ display: 'flex', marginTop: u(14), ...rl, color: '#F3D98B', fontWeight: 700, letterSpacing: u(4), textTransform: 'uppercase', textShadow: `0 ${u(2)}px ${u(8)}px rgba(0,0,0,0.6)` }}>{d.designation}</div>
        ) : null}
        {d.subline ? (
          <div style={{ display: 'flex', marginTop: u(22), padding: `${u(16)}px ${u(20)}px`, borderRadius: u(10), background: 'rgba(5,12,36,0.62)', borderLeft: `${u(5)}px solid ${gold}` }}>
            <div style={{ display: 'flex', ...ms, color: '#FFFFFF', lineHeight: 1.45 }}>{d.subline}</div>
          </div>
        ) : null}
      </div>

      {/* footer */}
      <div style={{ position: 'absolute', left: 0, bottom: u(34), width: w, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: u(18) }}>
        <div style={{ display: 'flex', width: u(110), height: 2, background: rgba(gold, 0.6) }} />
        <div style={{ display: 'flex', fontSize: u(22), letterSpacing: u(4), color: gold }}>{d.site}</div>
        <div style={{ display: 'flex', width: u(110), height: 2, background: rgba(gold, 0.6) }} />
      </div>
    </div>
  )
}

/* ---------- 7. Midnight Orange ---------- */
// Dark navy, orange rings, white arc under the photo, dotted grids. Available for every occasion.

function DotGrid({ cols, rows, size, gap, color }: { cols: number; rows: number; size: number; gap: number; color: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap }}>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} style={{ display: 'flex', gap }}>
          {Array.from({ length: cols }).map((__, c) => (
            <div key={c} style={{ display: 'flex', width: size, height: size, background: color }} />
          ))}
        </div>
      ))}
    </div>
  )
}

export function Ember(d: CardData): ReactElement {
  const { w, h, styles } = d
  const orange = '#E2530F', navy = '#030B2F', deep = '#6B2A18'

  // Design 1080 wide me bana hai. Portrait me content beech me aata hai, rings canvas ke corners par rehti hain.
  const s = w / 1080
  const u = (n: number) => Math.round(n * s)
  const oy = Math.max(0, Math.round((h - w) / 2))

  // Line 1 (orange) = script. Line 2 (white) = headline, script wala hissa hata kar
  // ("Welcome to the team" -> WELCOME / TO THE TEAM, "Happy Birthday" -> sirf ek line).
  const script = d.script.trim()
  const second = continuation(d)

  const size1 = Math.max(52, Math.min(100, Math.floor(760 / (Math.max(1, script.length) * 0.8)))) // 760 wide max, so it stays clear of the top-right ring
  const size2 = Math.max(36, Math.min(Math.round(size1 * 0.68), Math.floor(880 / (Math.max(1, second.length) * 0.74))))

  const nameFs = d.name.length > 26 ? 26 : d.name.length > 20 ? 30 : d.name.length > 14 ? 34 : 38
  const msLen = d.subline.length

  const sc = textStyle(styles, 'script', u(size1), SANS)
  const hd = textStyle(styles, 'headline', u(size2), SANS)
  const nm = textStyle(styles, 'name', u(nameFs), SANS)
  const rl = textStyle(styles, 'role', u(25), SANS)
  const ms = textStyle(styles, 'message', u(msLen > 120 ? 22 : 25), SANS)

  const bm = d.badge ? d.badge.trim().match(/^(\d+)\s*(.*)$/) : null

  const D = 440 // photo diameter (design px)
  const photoTop = 328

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', overflow: 'hidden', background: navy, fontFamily: SANS, color: '#FFFFFF' }}>
      {/* corner rings */}
      <div style={{ position: 'absolute', left: w - u(209), top: u(-83), width: u(290), height: u(290), borderRadius: u(290), display: 'flex', border: `${u(88)}px solid ${orange}` }} />
      <div style={{ position: 'absolute', left: u(-160), bottom: u(-160), width: u(340), height: u(340), borderRadius: u(340), display: 'flex', border: `${u(70)}px solid ${deep}` }} />

      {/* dotted grids */}
      <div style={{ position: 'absolute', left: u(74), top: oy + u(352), display: 'flex' }}>
        <DotGrid cols={4} rows={5} size={u(5)} gap={u(8)} color="#FFFFFF" />
      </div>
      <div style={{ position: 'absolute', left: w - u(202), top: oy + u(742), display: 'flex' }}>
        <DotGrid cols={6} rows={4} size={u(5)} gap={u(8)} color="#FFFFFF" />
      </div>

      {/* logo */}
      <div style={{ position: 'absolute', top: u(46), left: u(56), display: 'flex' }}>
        <LogoPill d={d} height={u(52)} maxW={u(210)} />
      </div>

      {/* title: orange line + white line */}
      <div style={{ position: 'absolute', left: 0, top: oy + u(130), width: w, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', textAlign: 'center', ...sc, fontWeight: 400, color: orange, textTransform: 'uppercase', letterSpacing: u(2), lineHeight: 1.05 }}>{script}</div>
        {second ? (
          <div style={{ display: 'flex', justifyContent: 'center', textAlign: 'center', marginTop: u(4), ...hd, fontWeight: 400, color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: u(2), lineHeight: 1.1 }}>{second}</div>
        ) : null}
      </div>

      {/* photo with orange ring */}
      <div style={{ position: 'absolute', left: Math.round((w - u(D)) / 2), top: oy + u(photoTop), display: 'flex' }}>
        <Photo photo={d.photo} name={d.name} size={u(D)} radius={u(D)} bw={u(12)} bc={orange} color={orange} />
      </div>

      {/* white arc under the photo, with a dot at each end */}
      <div style={{ position: 'absolute', left: Math.round((w - u(560)) / 2), top: oy + u(photoTop + D / 2), display: 'flex' }}>
        <svg width={u(560)} height={u(262)} viewBox="0 0 560 262" xmlns="http://www.w3.org/2000/svg">
          <path d="M41 58 A246 246 0 0 0 519 58" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" />
          <circle cx="41" cy="58" r="9" fill="#FFFFFF" />
          <circle cx="519" cy="58" r="9" fill="#FFFFFF" />
        </svg>
      </div>

      {/* years medal (anniversary occasions) */}
      {d.badge ? (
        bm ? (
          <div style={{ position: 'absolute', left: Math.round(w / 2 + u(100)), top: oy + u(photoTop + 318), width: u(116), height: u(116), borderRadius: u(116), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: orange, border: `${u(5)}px solid #FFFFFF`, boxShadow: `0 ${u(8)}px ${u(20)}px rgba(0,0,0,0.45)` }}>
            <div style={{ display: 'flex', fontSize: u(bm[1].length > 2 ? 36 : 48), fontWeight: 700, color: '#FFFFFF', lineHeight: 1 }}>{bm[1]}</div>
            <div style={{ display: 'flex', fontSize: u(16), fontWeight: 700, color: '#FFFFFF', letterSpacing: u(2), textTransform: 'uppercase', marginTop: u(2) }}>{bm[2] || 'Years'}</div>
          </div>
        ) : (
          <div style={{ position: 'absolute', left: Math.round(w / 2 + u(90)), top: oy + u(photoTop + 350), display: 'flex', padding: `${u(8)}px ${u(26)}px`, borderRadius: u(40), background: orange, color: '#FFFFFF', fontSize: u(26), fontWeight: 700 }}>{d.badge}</div>
        )
      ) : null}

      {/* name box + designation */}
      <div style={{ position: 'absolute', left: 0, top: oy + u(826), width: w, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: u(408), maxWidth: u(860), padding: `${u(14)}px ${u(40)}px`, background: '#FFFFFF' }}>
          <div style={{ display: 'flex', justifyContent: 'center', textAlign: 'center', ...nm, fontWeight: 700, color: orange, textTransform: 'uppercase', lineHeight: 1.1 }}>{d.name}</div>
        </div>
        {d.designation ? (
          <div style={{ display: 'flex', justifyContent: 'center', textAlign: 'center', marginTop: u(14), ...rl, color: '#FFFFFF', letterSpacing: u(2), textTransform: 'uppercase' }}>{d.designation}</div>
        ) : null}
      </div>

      {/* message */}
      {d.subline ? (
        <div style={{ position: 'absolute', left: u(110), top: oy + u(d.designation ? 962 : 928), width: u(860), display: 'flex', justifyContent: 'center', textAlign: 'center', ...ms, lineHeight: 1.35, color: '#DCE4F7' }}>{d.subline}</div>
      ) : null}
    </div>
  )
}

/* ---------- shared helpers: blue templates ---------- */

const svgUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

// design is 1080 wide; portrait me content beech me aata hai
function frame(d: CardData) {
  const s = d.w / 1080
  return {
    u: (n: number) => Math.round(n * s),
    oy: Math.max(0, Math.round((d.h - d.w) / 2)),
    H: Math.round(d.h / s),
  }
}

// shrink long text so it fits in the given width
const fit = (text: string, max: number, width: number) =>
  Math.min(max, Math.floor(width / (Math.max(1, text.length) * 0.72)))

/* ---------- 8. Blue Split ---------- */

const STRIPES_URI = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180">
<defs><clipPath id="c"><circle cx="90" cy="90" r="90"/></clipPath></defs>
<g clip-path="url(#c)" stroke="#FFFFFF" stroke-width="4">
${Array.from({ length: 30 }, (_, i) => `<line x1="${i * 13 - 180}" y1="180" x2="${i * 13}" y2="0"/>`).join('')}
</g></svg>`)

export function BlueSplit(d: CardData): ReactElement {
  const { w, h, styles } = d
  const { u, oy } = frame(d)
  const cream = '#FFFDF0'
  const rest = continuation(d)
  const longestWord = rest.split(/\s+/).reduce((a, b) => (b.length > a.length ? b : a), '')
  const hdBase = rest.length > 24 ? 54 : rest.length > 14 ? 66 : 100

  const sc = textStyle(styles, 'script', u(fit(d.script, 160, 760)), SCRIPT)
  const hd = textStyle(styles, 'headline', u(fit(longestWord, hdBase, 450)), SANS)
  const nm = textStyle(styles, 'name', u(d.name.length > 20 ? 34 : d.name.length > 14 ? 42 : 52), SANS)
  const rl = textStyle(styles, 'role', u(24), SANS)
  const ms = textStyle(styles, 'message', u(d.subline.length > 160 ? 21 : 24), SANS)

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', overflow: 'hidden', background: 'linear-gradient(170deg,#285269 0%,#1F4A6E 55%,#152A6E 100%)', fontFamily: SANS, color: cream }}>
      <div style={{ position: 'absolute', left: u(730), top: 0, width: u(350), height: h, display: 'flex', background: 'rgba(255,255,255,0.09)' }} />
      <img src={STRIPES_URI} width={u(180)} height={u(180)} style={{ position: 'absolute', left: u(-100), top: oy + u(480) }} />
      <img src={STRIPES_URI} width={u(180)} height={u(180)} style={{ position: 'absolute', left: u(890), top: oy + u(850) }} />

      <div style={{ position: 'absolute', top: u(56), right: u(56), display: 'flex' }}>
        <LogoPill d={d} height={u(64)} maxW={u(260)} />
      </div>

      <div style={{ position: 'absolute', left: u(100), top: oy + u(120), display: 'flex', ...sc, fontWeight: 400, lineHeight: 1.2 }}>{d.script}</div>
      <div style={{ position: 'absolute', left: u(100), top: oy + u(320), width: u(450), display: 'flex', ...hd, fontWeight: 700, textTransform: 'uppercase', lineHeight: 1.05 }}>{rest}</div>

      <div style={{ position: 'absolute', left: u(560), top: oy + u(260), width: u(440), height: u(660), display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: u(32), background: '#CBD5E1' }}>
        {d.photo ? (
          <img src={d.photo} width={u(440)} height={u(660)} style={{ objectFit: 'cover', borderRadius: u(32) }} />
        ) : (
          <div style={{ display: 'flex', fontSize: u(150), fontWeight: 700, color: '#1F4A6E' }}>{initials(d.name)}</div>
        )}
      </div>

      <div style={{ position: 'absolute', left: u(100), top: oy + u(600), width: u(530), minHeight: u(150), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: `${u(16)}px ${u(24)}px`, borderRadius: u(8), background: '#4C648F', textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', ...nm, fontWeight: 700, lineHeight: 1.15 }}>{d.name}</div>
        {d.designation ? <div style={{ display: 'flex', marginTop: u(8), ...rl }}>{d.designation}</div> : null}
      </div>

      {d.subline ? (
        <div style={{ position: 'absolute', left: u(100), top: oy + u(785), width: u(420), display: 'flex', ...ms, lineHeight: 1.4, color: '#DCE7F7' }}>{d.subline}</div>
      ) : null}

      {d.badge ? (
        <div style={{ position: 'absolute', right: u(100), top: oy + u(890), display: 'flex', padding: `${u(12)}px ${u(34)}px`, borderRadius: u(40), background: cream, color: '#152A6E', fontSize: u(32), fontWeight: 700 }}>{d.badge}</div>
      ) : null}

      <div style={{ position: 'absolute', left: u(100), bottom: u(42), display: 'flex', fontSize: u(26) }}>{d.site}</div>
    </div>
  )
}

/* ---------- 9. Blue Wave (id: blueframe) ---------- */

export function BlueFrame(d: CardData): ReactElement {
  const { w, h, styles } = d
  const { u, oy, H } = frame(d)
  const blue = '#1D5FAE', navy = '#0B2559', light = '#9DD1FF'
  const y = (n: number) => n + oy // SVG design units
  const rest = continuation(d)

  const bgUri = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${H}" viewBox="0 0 1080 ${H}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#0B2559"/><stop offset="1" stop-color="#1D6FC4"/>
</linearGradient></defs>
<path d="M0 0 H1080 V${y(522)} C800 ${y(662)} 280 ${y(662)} 0 ${y(522)} Z" fill="#9DD1FF"/>
<path d="M0 0 H1080 V${y(500)} C800 ${y(640)} 280 ${y(640)} 0 ${y(500)} Z" fill="url(#g)"/>
<circle cx="1030" cy="60" r="230" fill="none" stroke="#FFFFFF" stroke-opacity="0.12" stroke-width="46"/>
<circle cx="40" cy="${y(420)}" r="150" fill="none" stroke="#FFFFFF" stroke-opacity="0.08" stroke-width="30"/>
</svg>`)

  const sc = textStyle(styles, 'script', u(fit(d.script, 132, 800)), SCRIPT)
  const hd = textStyle(styles, 'headline', u(rest.length > 24 ? 26 : 34), SANS)
  const nm = textStyle(styles, 'name', u(fit(d.name, 60, 880)), SANS)
  const rl = textStyle(styles, 'role', u(24), SANS)
  const ms = textStyle(styles, 'message', u(d.subline.length > 140 ? 20 : 23), SANS)

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', overflow: 'hidden', background: '#FFFFFF', fontFamily: SANS, color: navy }}>
      <img src={bgUri} width={w} height={h} style={{ position: 'absolute', top: 0, left: 0 }} />

      <div style={{ position: 'absolute', top: u(40), left: u(44), display: 'flex' }}>
        <LogoPill d={d} height={u(68)} maxW={u(220)} />
      </div>

      <div style={{ position: 'absolute', left: 0, top: oy + u(125), width: w, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ display: 'flex', ...sc, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.15 }}>{d.script}</div>
        <div style={{ display: 'flex', marginTop: u(4), ...hd, fontWeight: 700, color: light, textTransform: 'uppercase', letterSpacing: u(6) }}>{rest}</div>
      </div>

      <div style={{ position: 'absolute', left: u(346), top: oy + u(362), display: 'flex', borderRadius: u(388), border: `${u(14)}px solid #FFFFFF`, boxShadow: `0 ${u(18)}px ${u(40)}px rgba(11,37,89,0.35)` }}>
        <Photo photo={d.photo} name={d.name} size={u(360)} radius={u(360)} bw={0} bc="#FFFFFF" color={blue} />
      </div>

      <div style={{ position: 'absolute', left: u(90), top: oy + u(766), width: u(900), display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <div style={{ display: 'flex', ...nm, fontWeight: 700, textTransform: 'uppercase', lineHeight: 1.15 }}>{d.name}</div>
        {d.designation ? (
          <div style={{ display: 'flex', marginTop: u(10), padding: `${u(8)}px ${u(30)}px`, borderRadius: u(40), background: blue, color: '#FFFFFF', ...rl, fontWeight: 700 }}>{d.designation}</div>
        ) : null}
        {d.subline ? (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: u(16), maxWidth: u(840), ...ms, lineHeight: 1.35, color: '#475569' }}>{d.subline}</div>
        ) : null}
      </div>

      <div style={{ position: 'absolute', left: 0, bottom: u(22), width: w, display: 'flex', justifyContent: 'center', fontSize: u(21), fontWeight: 700, color: blue }}>{d.site}</div>
    </div>
  )
}

/* ---------- 10. Blue Card ---------- */

export function BlueCard(d: CardData): ReactElement {
  const { w, h, styles } = d
  const { u, oy, H } = frame(d)
  const navy = '#0B3A75', light = '#5EB3F6'

  // Welcome ke default text par "New / Employee"; user edit kare ya dusra occasion ho to uska text
  const isWelcome = d.script.trim() === 'Welcome'
  const top = isWelcome ? 'New' : d.script
  const big = isWelcome && d.headline.trim() === 'Welcome to the team' ? 'Employee' : continuation(d)

  const bgUri = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${H}" viewBox="0 0 1080 ${H}">
<path d="M0 0 H230 C130 90 50 210 0 350 Z" fill="#5EB3F6"/>
<path d="M0 0 H180 C100 80 35 180 0 290 Z" fill="#FFFFFF"/>
<path d="M1080 ${H} H850 C950 ${H - 90} 1030 ${H - 210} 1080 ${H - 350} Z" fill="#5EB3F6"/>
<path d="M1080 ${H} H900 C980 ${H - 80} 1045 ${H - 180} 1080 ${H - 290} Z" fill="#FFFFFF"/>
</svg>`)

  const sc = textStyle(styles, 'script', u(fit(top, 100, 800)), SCRIPT)
  const hd = textStyle(styles, 'headline', u(big.length > 14 ? 56 : fit(big, 136, 800)), SANS)
  const nm = textStyle(styles, 'name', u(fit(d.name, 52, 640)), SANS)
  const rl = textStyle(styles, 'role', u(28), SANS)
  const ms = textStyle(styles, 'message', u(d.subline.length > 120 ? 18 : 22), SANS)

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', overflow: 'hidden', background: navy, fontFamily: SANS, color: navy }}>
      <img src={bgUri} width={w} height={h} style={{ position: 'absolute', top: 0, left: 0 }} />

      <div style={{ position: 'absolute', left: 0, top: oy + u(50), width: w, display: 'flex', justifyContent: 'center', ...sc, fontWeight: 700, color: light, lineHeight: 1.1 }}>{top}</div>
      <div style={{ position: 'absolute', left: u(80), top: oy + u(155), width: u(920), display: 'flex', justifyContent: 'center', textAlign: 'center', ...hd, fontWeight: 700, color: '#FFFFFF', textTransform: 'uppercase', lineHeight: 1.05 }}>{big}</div>

      <div style={{ position: 'absolute', left: u(190), top: oy + u(350), width: u(700), height: u(550), display: 'flex', overflow: 'hidden', borderRadius: u(40), background: '#FFFFFF', boxShadow: `0 ${u(18)}px ${u(40)}px rgba(0,0,0,0.3)` }}>
        <div style={{ display: 'flex', width: u(700), height: u(170), background: 'linear-gradient(180deg,#3B9BE8 0%,#1673C8 100%)' }} />
      </div>

      <div style={{ position: 'absolute', left: u(352), top: oy + u(298), display: 'flex', borderRadius: u(376), border: `${u(12)}px solid #FFFFFF` }}>
        <Photo photo={d.photo} name={d.name} size={u(352)} radius={u(352)} bw={0} bc="#FFFFFF" color={navy} />
      </div>

      <div style={{ position: 'absolute', left: u(220), top: oy + u(690), width: u(640), display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <div style={{ display: 'flex', ...nm, fontWeight: 700, textTransform: 'uppercase', lineHeight: 1.15 }}>{d.name}</div>
        {d.designation ? <div style={{ display: 'flex', marginTop: u(4), ...rl }}>{d.designation}</div> : null}
        {d.subline ? <div style={{ display: 'flex', justifyContent: 'center', marginTop: u(12), ...ms, lineHeight: 1.35, color: '#475569' }}>{d.subline}</div> : null}
      </div>

      <div style={{ position: 'absolute', left: 0, bottom: u(48), width: w, display: 'flex', justifyContent: 'center' }}>
        <LogoPill d={d} height={u(64)} maxW={u(300)} />
      </div>
    </div>
  )
}


/* ---------- 11 & 12. Lantern Night (bg-5) + Golden Baubles (bg-6) ---------- */

function Festive(d: CardData, side: boolean): ReactElement {
  const { w, h, styles, bg } = d
  const { u, oy } = frame(d)
  const gold = '#E5C468', pale = '#FFE9A8', base = side ? '#0B1027' : '#0A1238'

  // side = baubles right me hain, isliye content left column me
  const colX = side ? 50 : 60
  const colW = side ? 560 : 960
  const P = side ? 310 : 380

  // bg-5 = 736x1063, bg-6 = 1200x1069 (stretch nahi hogi)
  const imgH = Math.round(w / (side ? 1200 / 1069 : 736 / 1063))
  const imgTop = side ? 0 : -u(oy ? 140 : 230)

  const lines = side ? d.script.trim().split(/\s+/) : [d.script]
  const longest = Math.max(1, ...lines.map((l) => l.length))
  const titleSize = Math.min(side ? 104 : 120, Math.floor(colW / (longest * 0.5)))
  const sub = subTitle(d)

  const sc = textStyle(styles, 'script', u(titleSize), SCRIPT)
  const hd = textStyle(styles, 'headline', u(sub.length > 24 ? 22 : 27), SANS)
  const nm = textStyle(styles, 'name', u(fit(d.name, 52, colW)), SANS)
  const rl = textStyle(styles, 'role', u(24), SANS)
  const ms = textStyle(styles, 'message', u(d.subline.length > 130 ? 21 : 24), SANS)

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', overflow: 'hidden', background: base, fontFamily: SANS, color: '#FFFFFF' }}>
      {bg ? <img src={bg} width={w} height={imgH} style={{ position: 'absolute', top: imgTop, left: 0 }} /> : null}
      {side ? (
        <div style={{ position: 'absolute', left: 0, top: imgH - u(160), width: w, height: u(162), display: 'flex', background: `linear-gradient(180deg, ${rgba(base, 0)} 0%, ${base} 100%)` }} />
      ) : null}

      <div style={{ position: 'absolute', top: u(40), left: u(44), display: 'flex' }}>
        <LogoPill d={d} height={u(50)} maxW={u(210)} />
      </div>

      <div style={{ position: 'absolute', left: u(colX), top: oy + u(145), width: u(colW), height: u(850), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        {lines.map((l, i) => (
          <div key={i} style={{ display: 'flex', ...sc, fontWeight: 700, color: pale, lineHeight: 1.1, textShadow: `0 ${u(4)}px ${u(16)}px rgba(0,0,0,0.6)` }}>{l}</div>
        ))}
        {sub ? (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: u(6), ...hd, fontWeight: 700, letterSpacing: u(3), textTransform: 'uppercase' }}>{sub}</div>
        ) : null}

        <div style={{ position: 'relative', display: 'flex', width: u(P), height: u(P), marginTop: u(28) }}>
          <Photo photo={d.photo} name={d.name} size={u(P)} radius={u(P)} bw={u(8)} bc={gold} color={base} shadow={`0 0 ${u(44)}px ${rgba(gold, 0.45)}`} />
          {d.badge ? (
            <div style={{ position: 'absolute', left: 0, bottom: u(-16), width: u(P), display: 'flex', justifyContent: 'center' }}>
              <div style={{ display: 'flex', padding: `${u(7)}px ${u(28)}px`, borderRadius: u(40), background: gold, color: base, fontSize: u(28), fontWeight: 700 }}>{d.badge}</div>
            </div>
          ) : null}
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', marginTop: u(32), ...nm, fontWeight: 700, textTransform: 'uppercase', lineHeight: 1.15 }}>{d.name}</div>
        {d.designation ? (
          <div style={{ display: 'flex', marginTop: u(8), ...rl, color: gold, letterSpacing: u(3), textTransform: 'uppercase' }}>{d.designation}</div>
        ) : null}
        {d.subline ? (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: u(16), maxWidth: u(side ? 530 : 820), ...ms, lineHeight: 1.4, color: '#DCE4F7' }}>{d.subline}</div>
        ) : null}
      </div>

      <div style={{ position: 'absolute', left: u(colX), bottom: u(28), width: u(colW), display: 'flex', justifyContent: 'center', fontSize: u(21), letterSpacing: u(3), color: gold }}>{d.site}</div>
    </div>
  )
}

export const Lantern = (d: CardData) => Festive(d, false)


export function Bauble(d: CardData): ReactElement {
  const { w, h, styles, bg } = d
  const { u, oy } = frame(d)
  const base = '#0B1027', gold = '#E5C468', pale = '#FFE29A'
  const sub = subTitle(d)
  const imgH = Math.round(w * 1069 / 1200)
  const P = 320 // photo size

  const sc = textStyle(styles, 'script', u(Math.min(128, Math.floor(920 / (Math.max(1, d.script.length) * 0.48)))), SCRIPT)
  const hd = textStyle(styles, 'headline', u(sub.length > 24 ? 24 : 28), SANS)
  const nm = textStyle(styles, 'name', u(fit(d.name, 50, 760)), SANS)
  const rl = textStyle(styles, 'role', u(25), SANS)
  const ms = textStyle(styles, 'message', u(d.subline.length > 130 ? 24 : 27), SANS)

  const line = <div style={{ display: 'flex', width: u(70), height: u(2), background: gold }} />

  return (
    <div style={{ position: 'relative', width: w, height: h, display: 'flex', overflow: 'hidden', background: base, fontFamily: SANS, color: '#FFFFFF' }}>
      {bg ? <img src={bg} width={w} height={imgH} style={{ position: 'absolute', top: 0, left: 0 }} /> : null}
      <div style={{ position: 'absolute', left: 0, top: imgH - u(180), width: w, height: u(182), display: 'flex', background: `linear-gradient(180deg, ${rgba(base, 0)} 0%, ${base} 100%)` }} />
      {/* dim layer: centre me zyada dark, taaki text saaf dikhe */}
      <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, display: 'flex', background: `linear-gradient(90deg, ${rgba(base, 0.45)} 0%, ${rgba(base, 0.74)} 40%, ${rgba(base, 0.7)} 65%, ${rgba(base, 0.25)} 100%)` }} />

      {/* double gold frame */}
      <div style={{ position: 'absolute', left: u(22), top: u(22), width: w - u(44), height: h - u(44), display: 'flex', border: `${u(3)}px solid ${rgba(gold, 0.75)}`, borderRadius: u(18) }} />
      <div style={{ position: 'absolute', left: u(34), top: u(34), width: w - u(68), height: h - u(68), display: 'flex', border: `1px solid ${rgba(gold, 0.4)}`, borderRadius: u(10) }} />

      <div style={{ position: 'absolute', left: 0, top: u(48), width: w, display: 'flex', justifyContent: 'center' }}>
        <LogoPill d={d} height={u(46)} maxW={u(210)} />
      </div>

      <div style={{ position: 'absolute', left: u(80), top: oy + u(135), width: u(920), height: u(865), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <div style={{ display: 'flex', ...sc, fontWeight: 700, color: pale, lineHeight: 1.1, textShadow: `0 ${u(4)}px ${u(18)}px rgba(0,0,0,0.85)` }}>{d.script}</div>
        {sub ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: u(18), marginTop: u(4) }}>
            {line}
            <div style={{ display: 'flex', ...hd, fontWeight: 700, letterSpacing: u(3), textTransform: 'uppercase' }}>{sub}</div>
            {line}
          </div>
        ) : null}

        <div style={{ position: 'relative', display: 'flex', width: u(P + 32), height: u(P + 32), marginTop: u(24), alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: u(P + 32), height: u(P + 32), borderRadius: u(P + 32), display: 'flex', border: `${u(2)}px solid ${rgba(gold, 0.7)}` }} />
          <Photo photo={d.photo} name={d.name} size={u(P)} radius={u(P)} bw={u(9)} bc={gold} color={base} shadow={`0 0 ${u(60)}px ${rgba(gold, 0.55)}`} />
          {d.badge ? (
            <div style={{ position: 'absolute', left: 0, bottom: u(-12), width: u(P + 32), display: 'flex', justifyContent: 'center' }}>
              <div style={{ display: 'flex', padding: `${u(6)}px ${u(26)}px`, borderRadius: u(40), background: '#FFFFFF', color: base, fontSize: u(26), fontWeight: 700 }}>{d.badge}</div>
            </div>
          ) : null}
        </div>

        <div style={{ display: 'flex', marginTop: u(26), padding: `${u(10)}px ${u(46)}px`, borderRadius: u(50), background: 'linear-gradient(90deg,#B98F2E 0%,#FBE7A6 50%,#B98F2E 100%)', color: base, ...nm, fontWeight: 700, textTransform: 'uppercase', lineHeight: 1.15 }}>{d.name}</div>
        {d.designation ? (
          <div style={{ display: 'flex', marginTop: u(12), ...rl, fontWeight: 700, color: pale, letterSpacing: u(5), textTransform: 'uppercase' }}>{d.designation}</div>
        ) : null}
        {d.subline ? (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: u(16), maxWidth: u(800), ...ms, lineHeight: 1.35, color: '#FFFFFF', textShadow: `0 ${u(2)}px ${u(8)}px rgba(0,0,0,0.9)` }}>{d.subline}</div>
        ) : null}
      </div>

      <div style={{ position: 'absolute', left: 0, bottom: u(46), width: w, display: 'flex', justifyContent: 'center', fontSize: u(22), letterSpacing: u(3), color: gold }}>{d.site}</div>
    </div>
  )
}

/* ---------- 14-16. Sky series: Garland, Diagonal, Mosaic ---------- */
const SERIF = 'Playfair Display'
const CURSIVE = 'Great Vibes'
const INK = '#0A1B45', ROYAL = '#0B5CB8', GOLD = '#F2B93B', CORAL = '#F0644B'

function sky(d: CardData, width: number, maxTitle: number) {
  const { u } = frame(d)
  const words = d.script.trim().split(/\s+/)
  const big = words.pop() || ''
  const size = (t: string, max: number) => u(Math.min(max, Math.floor(width / (Math.max(1, t.length) * 0.56))))
  return {
    top: words.length ? words.join(' ') : subTitle(d),
    big,
    role: [d.designation, d.badge].filter(Boolean).join(', '),
    title: textStyle(d.styles, 'script', size(big, maxTitle), SERIF),
    name: textStyle(d.styles, 'name', size(d.name, 46), SANS),
    rl: textStyle(d.styles, 'role', u(23), SANS),
    msg: textStyle(d.styles, 'message', u(d.subline.length > 130 ? 22 : 25), SANS),
  }
}

function Art({ d, body }: { d: CardData; body: string }) {
  const { H } = frame(d)
  return (
    <img src={svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${H}" viewBox="0 0 1080 ${H}">${body}</svg>`)} width={d.w} height={d.h} style={{ position: 'absolute', top: 0, left: 0 }} />
  )
}

const radial = (H: number) => `<defs><radialGradient id="g" cx="540" cy="${H / 2}" r="${H * 0.72}" gradientUnits="userSpaceOnUse">
<stop offset="0.3" stop-color="#FFFFFF"/><stop offset="0.7" stop-color="#E3F3FF"/><stop offset="1" stop-color="#9FD2FF"/></radialGradient></defs>
<rect width="1080" height="${H}" fill="url(#g)"/>`

function Pic({ d, width, height, radius }: { d: CardData; width: number; height: number; radius: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width, height, overflow: 'hidden', borderRadius: radius, background: '#CFE6F8' }}>
      {d.photo ? (
        <img src={d.photo} width={width} height={height} style={{ objectFit: 'cover', borderRadius: radius }} />
      ) : (
        <div style={{ display: 'flex', fontSize: width * 0.3, fontWeight: 700, color: ROYAL }}>{initials(d.name)}</div>
      )}
    </div>
  )
}

const skyRoot = (d: CardData) => ({
  position: 'relative' as const, display: 'flex', overflow: 'hidden', width: d.w, height: d.h, background: '#FFFFFF', fontFamily: SANS, color: INK,
})

/* ----- 14. Festive Garland ----- */
export function SkyArch(d: CardData): ReactElement {
  const { u, oy, H } = frame(d)
  const t = sky(d, 860, 92)
  const cy = oy + 575
  const colors = [ROYAL, GOLD, CORAL, '#35B8A6']

  const rays = Array.from({ length: 24 }, (_, i) => {
    const p = (a: number) => `${540 + Math.cos(a) * 520},${cy + Math.sin(a) * 520}`
    const a = (i * Math.PI) / 12
    return `<polygon points="540,${cy} ${p(a)} ${p(a + 0.12)}" fill="#6FBBF5" fill-opacity="0.13"/>`
  }).join('')
  const flags = Array.from({ length: 18 }, (_, i) => {
    const x = i * 62
    const y = 8 + Math.sin((i / 17) * Math.PI) * 34
    return `<polygon points="${x},${y} ${x + 54},${y + 4} ${x + 27},${y + 56}" fill="${colors[i % 4]}"/>`
  }).join('')
  const balloon = (x: number, y: number, r: number, c: string) =>
    `<path d="M${x} ${y + r * 1.2} q -26 60 0 120 t 0 110" fill="none" stroke="#7B93B5" stroke-width="3"/>
<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.22}" fill="${c}"/>
<ellipse cx="${x - r * 0.35}" cy="${y - r * 0.45}" rx="${r * 0.18}" ry="${r * 0.32}" fill="#FFFFFF" fill-opacity="0.6"/>`
  const art = `${radial(H)}${rays}${flags}
${balloon(105, cy - 90, 58, ROYAL)}${balloon(195, cy + 40, 44, GOLD)}${balloon(975, cy - 90, 58, CORAL)}${balloon(885, cy + 40, 44, '#35B8A6')}
<path d="M0 ${H - 100} C270 ${H - 180} 560 ${H - 30} 1080 ${H - 130} V${H} H0 Z" fill="#8CC8FA"/>
<path d="M0 ${H - 60} C300 ${H - 130} 700 ${H} 1080 ${H - 80} V${H} H0 Z" fill="#0A2A66"/>`

  return (
    <div style={skyRoot(d)}>
      <Art d={d} body={art} />
    <div style={{ position: 'absolute', left: u(56), top: u(108), display: 'flex' }}><LogoImg d={d} height={u(104)} maxW={u(320)} color={INK} /></div>
      <div style={{ position: 'absolute', left: u(90), top: oy + u(178), width: u(900), display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <div style={{ display: 'flex', fontFamily: CURSIVE, fontSize: u(76), color: CORAL, lineHeight: 1.05 }}>{t.top}</div>
        <div style={{ display: 'flex', ...t.title, fontWeight: 700, lineHeight: 1.15 }}>{t.big}</div>
        <div style={{ display: 'flex', marginTop: u(14), padding: u(10), borderRadius: u(410), background: '#FFFFFF', border: `${u(6)}px solid ${GOLD}` }}>
          <Pic d={d} width={u(358)} height={u(358)} radius={u(358)} />
        </div>
        <div style={{ display: 'flex', marginTop: u(-36), padding: `${u(10)}px ${u(48)}px`, borderRadius: u(50), background: ROYAL, border: `${u(5)}px solid #FFFFFF`, color: '#FFFFFF', ...t.name, fontWeight: 700 }}>{d.name}</div>
        {t.role ? <div style={{ display: 'flex', marginTop: u(8), ...t.rl, fontWeight: 700, color: ROYAL }}>{t.role}</div> : null}
        {d.subline ? <div style={{ display: 'flex', justifyContent: 'center', width: u(640), marginTop: u(10), ...t.msg, lineHeight: 1.35 }}>{d.subline}</div> : null}
      </div>
      <div style={{ position: 'absolute', left: 0, bottom: u(18), width: d.w, display: 'flex', justifyContent: 'center', fontSize: u(21), color: '#FFFFFF' }}>With warm wishes, Team Anthem Infotech</div>
    </div>
  )
}

/* ----- 15. Diagonal Studio ----- */
export function SkyFade(d: CardData): ReactElement {
  const { u, oy, H } = frame(d)
  const t = sky(d, 430, 100)
  const dots = Array.from({ length: 80 }, (_, i) =>
    `<circle cx="${862 + (i % 8) * 27}" cy="${30 + Math.floor(i / 8) * 17}" r="3" fill="#FFFFFF" fill-opacity="0.55"/>`
  ).join('')
  const art = `${radial(H)}
<circle cx="0" cy="${H}" r="330" fill="none" stroke="#6FBBF5" stroke-opacity="0.35" stroke-width="60"/>
<circle cx="0" cy="${H}" r="220" fill="none" stroke="#6FBBF5" stroke-opacity="0.25" stroke-width="30"/>
<polygon points="610,0 640,0 500,${H} 470,${H}" fill="${GOLD}"/>
<polygon points="660,0 1080,0 1080,${H} 520,${H}" fill="#0A2A66"/>
<polygon points="900,${H} 1080,${H - 420} 1080,${H}" fill="#1673C8"/>${dots}`

  return (
    <div style={skyRoot(d)}>
      <Art d={d} body={art} />
      <div style={{ position: 'absolute', left: u(56), top: u(48), display: 'flex' }}><LogoImg d={d} height={u(84)} maxW={u(260)} color={INK} /></div>

      <div style={{ position: 'absolute', left: u(550), top: oy + u(210), display: 'flex', padding: u(12), borderRadius: u(36), background: '#FFFFFF', boxShadow: `0 ${u(24)}px ${u(50)}px rgba(0,0,0,0.3)` }}>
        <Pic d={d} width={u(456)} height={u(720)} radius={u(26)} />
      </div>

      <div style={{ position: 'absolute', left: u(56), top: oy + u(190), width: u(450), display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', fontFamily: CURSIVE, fontSize: u(92), color: ROYAL, lineHeight: 1.1 }}>{t.top}</div>
        <div style={{ display: 'flex', ...t.title, fontWeight: 700, lineHeight: 1.15 }}>{t.big}</div>
        <div style={{ display: 'flex', width: u(120), height: u(8), margin: `${u(24)}px 0`, background: GOLD }} />
        {d.subline ? <div style={{ display: 'flex', width: u(420), ...t.msg, lineHeight: 1.5 }}>{d.subline}</div> : null}
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: u(34), width: u(440), padding: `${u(22)}px ${u(26)}px`, borderRadius: u(18), background: '#FFFFFF', borderLeft: `${u(10)}px solid ${ROYAL}`, boxShadow: `0 ${u(12)}px ${u(30)}px rgba(10,27,69,0.16)` }}>
          <div style={{ display: 'flex', ...t.name, fontWeight: 700, color: ROYAL }}>{d.name}</div>
          {t.role ? <div style={{ display: 'flex', marginTop: u(6), ...t.rl }}>{t.role}</div> : null}
        </div>
      </div>
      <div style={{ position: 'absolute', left: u(56), bottom: u(44), display: 'flex', flexDirection: 'column', fontSize: u(22) }}>
        <div style={{ display: 'flex' }}>With warm wishes,</div>
        <div style={{ display: 'flex', fontWeight: 700 }}>Team Anthem Infotech</div>
      </div>
    </div>
  )
}

/* ----- 16. Cutout ----- */
export function SkyCircle(d: CardData): ReactElement {
  const { u, oy, H } = frame(d)
  const words = d.script.trim().split(/\s+/)
  const top = words.length > 1 ? words[0] : ''
  const big = words.length > 1 ? words.slice(1).join(' ') : words[0]
  const sub = top ? '' : subTitle(d)

  const BAND = 80
  const boxW = oy ? 620 : 500
  const boxH = Math.round((boxW * 900) / 700)
  const photoTop = H - BAND - boxH
  const archX = 1080 - boxW - 30
  const r = boxW / 2
  // const cut = d.photo?.startsWith('data:image/png')

  const title = textStyle(d.styles, 'script', u(Math.min(128, Math.floor(940 / (Math.max(1, big.length) * 0.56)))), SERIF)
  const hd = textStyle(d.styles, 'headline', u(34), SANS)
  const nm = textStyle(d.styles, 'name', u(fit(d.name, 56, 1080 - boxW - 130)), SERIF)
  const rl = textStyle(d.styles, 'role', u(26), SANS)
  const ms = textStyle(d.styles, 'message', u(d.subline.length > 130 ? 24 : 27), SANS)

  const arch = (gap: number) =>
    `M${archX - gap} ${H - BAND} V${photoTop + r} A${r + gap} ${r + gap} 0 0 1 ${archX + boxW + gap} ${photoTop + r} V${H - BAND}`
  const dots = Array.from({ length: 30 }, (_, i) =>
    `<circle cx="${930 + (i % 6) * 22}" cy="${44 + Math.floor(i / 6) * 22}" r="3.5" fill="#1673C8" fill-opacity="0.35"/>`
  ).join('')
  const art = `${radial(H)}${dots}
<path d="${arch(0)} Z" fill="#CDE8FF"/>
<path d="${arch(18)}" fill="none" stroke="#D9A32E" stroke-width="5"/>
<rect x="0" y="${H - BAND}" width="1080" height="${BAND}" fill="#0A2A66"/>
<rect x="0" y="${H - BAND}" width="1080" height="6" fill="#D9A32E"/>`

  return (
    <div style={skyRoot(d)}>
      <Art d={d} body={art} />
           <div style={{ position: 'absolute', left: u(archX), bottom: u(BAND), width: u(boxW), height: u(boxH), display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#CDE8FF', borderRadius: `${u(r)}px ${u(r)}px 0 0` }}>
        {d.photo ? (
          <img src={d.photo} width={u(boxW)} height={u(boxH)} style={{ objectFit: 'cover', borderRadius: `${u(r)}px ${u(r)}px 0 0` }} />
        ) : (
          <div style={{ display: 'flex', fontSize: u(150), fontWeight: 700, color: ROYAL }}>{initials(d.name)}</div>
        )}
      </div>

      <div style={{ position: 'absolute', left: u(56), top: u(36), display: 'flex', alignItems: 'center', gap: u(18) }}>
        <LogoImg d={d} height={u(92)} maxW={u(260)} color={INK} />
        {d.logoRatio < 1.5 ? (
          <div style={{ display: 'flex', fontSize: u(30), fontWeight: 700, color: INK }}>Anthem Infotech Pvt Ltd</div>
        ) : null}
      </div>

      <div style={{ position: 'absolute', left: 0, top: u(oy ? 180 : 140), width: d.w, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {top ? <div style={{ display: 'flex', fontFamily: CURSIVE, fontSize: u(84), color: '#A86F0A', lineHeight: 1 }}>{top}</div> : null}
        <div style={{ display: 'flex', ...title, fontWeight: 700, lineHeight: 1.15 }}>{big}</div>
        {sub ? <div style={{ display: 'flex', ...hd, fontWeight: 700, color: '#A86F0A' }}>{sub}</div> : null}
      </div>

      <div style={{ position: 'absolute', left: u(56), top: u(photoTop), width: u(1080 - boxW - 110), height: u(boxH), display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ display: 'flex', ...nm, fontWeight: 700, color: ROYAL, lineHeight: 1.2 }}>{d.name}</div>
        {d.designation ? <div style={{ display: 'flex', marginTop: u(4), ...rl }}>{d.designation}</div> : null}
        {d.badge ? (
          <div style={{ display: 'flex', marginTop: u(14) }}>
            <div style={{ display: 'flex', padding: `${u(6)}px ${u(22)}px`, borderRadius: u(30), background: GOLD, fontSize: u(24), fontWeight: 700 }}>{d.badge}</div>
          </div>
        ) : null}
        <div style={{ display: 'flex', width: u(120), height: u(6), margin: `${u(26)}px 0`, background: GOLD }} />
        {d.subline ? <div style={{ display: 'flex', ...ms, lineHeight: 1.5 }}>{d.subline}</div> : null}
      </div>

      <div style={{ position: 'absolute', left: 0, bottom: 0, width: d.w, height: u(BAND - 6), display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `0 ${u(56)}px`, color: '#FFFFFF', fontSize: u(23) }}>
        <div style={{ display: 'flex' }}>With warm wishes, Team Anthem Infotech</div>
        <div style={{ display: 'flex' }}>{d.site}</div>
      </div>
    </div>
  )
}


/* ----- 17. Free Cutout: photo bina kisi container ke ----- */
export function SkyCutout(d: CardData): ReactElement {
  const { u, oy, H } = frame(d)
  const words = d.script.trim().split(/\s+/)
  const big = words.pop() || ''
  const top = words.join(' ')
  const sub = top ? '' : subTitle(d)
  const width = oy ? 640 : 540
  const boxW = oy ? 710 : 630
  const boxH = Math.round((boxW * 900) / 700)
  const cut = d.photo?.startsWith('data:image/png')

  const title = textStyle(d.styles, 'script', u(Math.min(oy ? 148 : 130, Math.floor(width / (Math.max(1, big.length) * 0.54)))), SERIF)
  const nm = textStyle(d.styles, 'name', u(fit(d.name, 68, 520)), SERIF)
  const rl = textStyle(d.styles, 'role', u(24), SANS)
  const ms = textStyle(d.styles, 'message', u(d.subline.length > 130 ? 25 : 28), SANS)

  const ribbon = (p: string) => `<path d="${p}" fill="none" stroke="#D9A32E" stroke-width="18" stroke-linecap="round"/>`
  const art = `${radial(H)}
<circle cx="800" cy="${H - 320}" r="390" fill="none" stroke="#E2B23C" stroke-width="4"/>
${ribbon('M1030 -10 C950 50 1110 100 1035 160 S1020 230 1062 250')}
${ribbon(`M-10 ${H - 45} C60 ${H - 120} 100 ${H - 5} 170 ${H - 75}`)}`

  return (
    <div style={skyRoot(d)}>
      <Art d={d} body={art} />
      {cut ? (
        <img src={d.photo!} width={u(boxW)} height={u(boxH)} style={{ position: 'absolute', right: 0, bottom: 0 }} />
      ) : (
        <div style={{ position: 'absolute', right: u(50), bottom: 0, display: 'flex' }}>
          <Pic d={d} width={u(460)} height={u(660)} radius={u(230)} />
        </div>
      )}

      <div style={{ position: 'absolute', left: u(56), top: u(44), display: 'flex', alignItems: 'center', gap: u(20) }}>
        <LogoImg d={d} height={u(96)} maxW={u(260)} color={INK} />
        {d.logoRatio < 1.5 ? (
          <div style={{ display: 'flex', paddingLeft: u(20), borderLeft: `${u(3)}px solid ${INK}`, fontSize: u(34), fontWeight: 700 }}>Anthem Infotech Pvt Ltd</div>
        ) : null}
      </div>

      <div style={{ position: 'absolute', left: u(56), top: u(oy + 180), width: u(width + 40), display: 'flex', flexDirection: 'column' }}>
        {top ? <div style={{ display: 'flex', fontFamily: CURSIVE, fontSize: u(124), color: '#A86F0A', lineHeight: 1 }}>{top}</div> : null}
        <div style={{ display: 'flex', ...title, fontWeight: 700, lineHeight: 1.1 }}>{big}</div>
        {sub ? <div style={{ display: 'flex', fontSize: u(30), fontWeight: 700, color: '#A86F0A' }}>{sub}</div> : null}
        <div style={{ display: 'flex', marginTop: u(6), ...nm, fontWeight: 700, color: ROYAL, lineHeight: 1.2 }}>{d.name}</div>
        {d.designation || d.badge ? <div style={{ display: 'flex', ...rl }}>{[d.designation, d.badge].filter(Boolean).join(', ')}</div> : null}
        <div style={{ display: 'flex', width: u(190), height: u(5), margin: `${u(28)}px 0`, background: GOLD }} />
        {d.subline ? <div style={{ display: 'flex', width: u(410), ...ms, lineHeight: 1.5 }}>{d.subline}</div> : null}
        <div style={{ display: 'flex', marginTop: u(36), fontSize: u(26) }}>With warm wishes,</div>
        <div style={{ display: 'flex', fontSize: u(28), fontWeight: 700 }}>Team Anthem Infotech</div>
      </div>
    </div>
  )
}


/* ----- 18. Polaroid ----- */
export function SkyPolaroid(d: CardData): ReactElement {
  const { u, oy, H } = frame(d)
  const warm = /anniversary/i.test(d.label) // anniversary: beige theme, photo right
  const lines = d.script.trim().split(/\s+/)
  const longest = Math.max(1, ...lines.map((l) => l.length))
  const nth = ordinal(d.badge)
  const heading = warm ? `On your ${nth ? `${nth} ` : ''}${d.label}` : lines.length > 1 ? '' : subTitle(d)

  const sc = textStyle(d.styles, 'script', u(Math.min(160, Math.floor(520 / ((longest + 1) * 0.4)))), CURSIVE)
  const hd = textStyle(d.styles, 'headline', u(30), SANS)
  const nm = textStyle(d.styles, 'name', u(fit(d.name, 34, 390)), SANS)
  const ms = textStyle(d.styles, 'message', u(d.subline.length > 130 ? 25 : 28), SANS)
  const ink = warm ? '#3B1F12' : '#111827'
  const align = warm ? 'flex-start' : 'center'

  const colors = warm ? ['#C9972E', '#E8C468', '#A87618'] : ['#1D8FE1', '#35C6D6', '#7B6CF0']
  const confetti = Array.from({ length: 90 }, (_, i) => {
    const x = i % 2 ? (i * 37) % 300 : 780 + ((i * 53) % 300)
    const y = (i * 29) % 210
    return `<rect x="${x}" y="${y}" width="${5 + (i % 3) * 3}" height="${warm ? 6 : 14}" rx="2" fill="${colors[i % 3]}" fill-opacity="0.75" transform="rotate(${(i * 47) % 180} ${x} ${y})"/>`
  }).join('')
  const balloon = (x: number, y: number, r: number) =>
    `<path d="M${x} ${y + r * 1.2} q -18 40 0 80 t 0 90" fill="none" stroke="#8FB8CC" stroke-width="2"/>
<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.2}" fill="#8FD3EE" fill-opacity="0.85"/>
<ellipse cx="${x - r * 0.35}" cy="${y - r * 0.45}" rx="${r * 0.18}" ry="${r * 0.3}" fill="#FFFFFF" fill-opacity="0.7"/>`
  const [c1, c2] = warm ? ['#FFFDF9', '#E6D3C2'] : ['#FFFFFF', '#AEDFEA']
  const art = `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="${c1}"/><stop offset="0.65" stop-color="${c2}"/><stop offset="1" stop-color="${c1}"/></linearGradient></defs>
<rect width="1080" height="${H}" fill="url(#bg)"/>${confetti}
${warm ? '' : `${balloon(1040, H - 290, 58)}${balloon(960, H - 190, 46)}${balloon(1055, H - 150, 52)}`}`

  return (
    <div style={{ position: 'relative', display: 'flex', overflow: 'hidden', width: d.w, height: d.h, fontFamily: SANS, color: ink }}>
      <Art d={d} body={art} />

      <div style={{ position: 'absolute', left: 0, top: u(60) + Math.round(oy / 2), width: d.w, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: u(22) }}>
        <LogoImg d={d} height={u(195)} maxW={u(620)} color={ink} />
        {/* {d.logoRatio < 1.5 ? (
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: u(40), lineHeight: 1.15, color: '#374151' }}>
            <div style={{ display: 'flex', fontWeight: 700 }}>ANTHEM</div>
            <div style={{ display: 'flex' }}>INFOTECH</div>
          </div>
        ) : null} */}
      </div>

      <div style={{ position: 'absolute', left: u(warm ? 570 : 70), top: oy + u(260), width: u(440), height: u(700), display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: u(26), background: '#FFFFFF', boxShadow: `0 ${u(20)}px ${u(44)}px rgba(0,0,0,0.2)` }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: u(388), height: u(560), overflow: 'hidden', background: '#DDE7EE' }}>
          {d.photo ? (
            <img src={d.photo} width={u(388)} height={u(560)} style={{ objectFit: 'cover' }} />
          ) : (
            <div style={{ display: 'flex', fontSize: u(130), fontWeight: 700 }}>{initials(d.name)}</div>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: u(112), ...nm, fontWeight: 700, textTransform: 'uppercase' }}>{d.name}</div>
      </div>

      <div style={{ position: 'absolute', left: u(warm ? 60 : 545), top: oy + u(260), width: u(480), height: u(700), display: 'flex', flexDirection: 'column', alignItems: align, justifyContent: 'center' }}>
        {lines.map((l, i) => (
          <div key={i} style={{ display: 'flex', ...sc, color: ink, lineHeight: 1.05 }}>{i === lines.length - 1 ? `${l}!` : l}</div>
        ))}
        {heading ? (
          <div style={{ display: 'flex', width: u(470), justifyContent: align, textAlign: warm ? 'left' : 'center', marginTop: u(30), ...hd, fontWeight: 700, textTransform: 'uppercase', lineHeight: 1.3 }}>{heading}</div>
        ) : null}
        {d.subline ? (
          <div style={{ display: 'flex', width: u(430), justifyContent: align, textAlign: warm ? 'left' : 'center', marginTop: u(30), ...ms, lineHeight: 1.5 }}>{d.subline}</div>
        ) : null}
      </div>

      <div style={{ position: 'absolute', left: 0, bottom: u(36), width: d.w, display: 'flex', justifyContent: 'center', fontSize: u(25), fontWeight: 700, letterSpacing: u(1) }}>{d.site}</div>
    </div>
  )
}