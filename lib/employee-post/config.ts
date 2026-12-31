// lib/employee-post/config.ts
// Pure data + helpers. Safe to import on both client and server.

export const COMPANY = process.env.NEXT_PUBLIC_COMPANY_NAME || 'Anthem Infotech'

/* ---------------- Format / layout / decor ---------------- */

export type FormatId = 'square' | 'portrait'
export const FORMATS: Record<FormatId, { w: number; h: number; label: string; hint: string }> = {
  square: { w: 1080, h: 1080, label: 'Square', hint: '1:1 Feed' },
  portrait: { w: 1080, h: 1350, label: 'Portrait', hint: '4:5 Instagram' },
}

export type LayoutId = 'centered' | 'split' | 'poster'
export const LAYOUT_LIST: { id: LayoutId; label: string; hint: string }[] = [
  { id: 'centered', label: 'Centered', hint: 'Photo in the middle' },
  { id: 'split', label: 'Split', hint: 'Photo left, text right' },
  { id: 'poster', label: 'Poster', hint: 'Full photo, text at bottom' },
]

export type DecorId = 'none' | 'rings' | 'confetti' | 'burst'
export const DECOR_LIST: { id: DecorId; label: string; icon: string }[] = [
  { id: 'none', label: 'Clean', icon: '▢' },
  { id: 'rings', label: 'Rings', icon: '◎' },
  { id: 'confetti', label: 'Confetti', icon: '✦' },
  { id: 'burst', label: 'Burst', icon: '☀' },
]

/* ---------------- Background themes ---------------- */

export interface Palette {
  bg: string
  text: string
  sub: string
  accent: string // always #RRGGBB
  onAccent: string
  panel: string // #RRGGBB
}

export interface BgTheme extends Palette {
  id: string
  label: string
}

export const BG_THEMES: Record<string, BgTheme> = {
  ocean: { id: 'ocean', label: 'Ocean', bg: 'linear-gradient(160deg,#0F2A5C 0%,#0E7490 100%)', text: '#FFFFFF', sub: '#D6E4F5', accent: '#5EEAD4', onAccent: '#0B1B3A', panel: '#0C2350' },
  sunset: { id: 'sunset', label: 'Sunset', bg: 'linear-gradient(160deg,#9D174D 0%,#F59E0B 100%)', text: '#FFFFFF', sub: '#FFF1D6', accent: '#FDE68A', onAccent: '#4A1230', panel: '#7F1240' },
  purple: { id: 'purple', label: 'Purple', bg: 'linear-gradient(160deg,#3B0764 0%,#EA580C 100%)', text: '#FFFFFF', sub: '#FDE6D6', accent: '#FCD34D', onAccent: '#2E0652', panel: '#2E0652' },
  emerald: { id: 'emerald', label: 'Emerald', bg: 'linear-gradient(160deg,#064E3B 0%,#10B981 100%)', text: '#FFFFFF', sub: '#D1FAE5', accent: '#FDE68A', onAccent: '#064E3B', panel: '#053F30' },
  rose: { id: 'rose', label: 'Rose', bg: 'linear-gradient(160deg,#881337 0%,#FB7185 100%)', text: '#FFFFFF', sub: '#FFE4E6', accent: '#FEF08A', onAccent: '#5B0F26', panel: '#6E0F2D' },
  midnight: { id: 'midnight', label: 'Midnight', bg: 'linear-gradient(160deg,#0B1B3A 0%,#1E293B 100%)', text: '#FFFFFF', sub: '#C7D2E5', accent: '#22D3EE', onAccent: '#0B1B3A', panel: '#0A1630' },
  royal: { id: 'royal', label: 'Royal', bg: 'linear-gradient(160deg,#1E1B4B 0%,#4F46E5 100%)', text: '#FFFFFF', sub: '#E0E7FF', accent: '#FBBF24', onAccent: '#1E1B4B', panel: '#17143D' },
  light: { id: 'light', label: 'Light', bg: 'linear-gradient(160deg,#FFFFFF 0%,#E2E8F0 100%)', text: '#0F172A', sub: '#475569', accent: '#2563EB', onAccent: '#FFFFFF', panel: '#CBD5E1' },
}
export const BG_THEME_LIST = Object.values(BG_THEMES)

export const isHex = (s: unknown): s is string => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s)

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) =>
    Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)))
  )
  return `#${ch.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

// Any picked colour -> full palette with readable text.
export function customPalette(hex: string): Palette {
  const n = parseInt(hex.slice(1), 16)
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  const light = lum > 0.62
  const dark = shade(hex, -0.38)
  return {
    bg: `linear-gradient(160deg,${hex} 0%,${dark} 100%)`,
    text: light ? '#111111' : '#FFFFFF',
    sub: light ? '#333333' : '#F1F5F9',
    accent: light ? '#111111' : '#FDE68A',
    onAccent: light ? '#FFFFFF' : '#111111',
    panel: dark,
  }
}

/* ---------------- Occasions + sample captions ---------------- */

export type OccasionId = 'welcome' | 'birthday' | 'anniversary' | 'marriage' | 'promotion' | 'achievement' | 'spotlight' | 'farewell'

export interface CaptionContext {
  name: string
  first: string
  role: string
  years: string // e.g. "3 years" or ""
  company: string
  tag: string // #CompanyName
}

export interface Occasion {
  id: OccasionId
  label: string
  description: string
  emoji: string
  defaultHeadline: string
  defaultSubline: string
  tagline: string // short second line, used by templates when the headline would repeat the big title
  templateSublines?: Partial<Record<TemplateId, string>> // longer default message for specific templates
  needsBadge?: boolean
  badgeFromJoining?: boolean // true = badge is auto-filled from the joining date (work anniversary only)
  enabled?: boolean // false = hidden from the occasion list (data is kept)
  defaultBg: string // only used for the small thumbnail in the occasion picker
  defaultDecor: DecorId
  defaultLayout: LayoutId
  aiBrief: string
  aiAngles: string
  captions: ((c: CaptionContext) => string)[]
}

const an = (s: string) => (/^[aeiou]/i.test(s) ? 'an' : 'a')
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export const OCCASIONS: Record<OccasionId, Occasion> = {
  welcome: {
    id: 'welcome', label: 'Welcome', description: 'New joiner', emoji: '👋',
    defaultHeadline: 'Welcome to the team',
    defaultSubline: 'We are thrilled to have you on board. Wishing you a wonderful journey, great learning and many happy moments with our team!',
    tagline: "We're Glad You're Here",
    defaultBg: 'ocean', defaultDecor: 'rings', defaultLayout: 'centered',
    aiBrief: 'Welcoming a new team member who just joined the company',
    aiAngles: '1) warm and personal welcome, 2) excitement about building together, 3) short and punchy welcome',
    captions: [
      ({ first, name, role, company, tag }) =>
        `🎉 Please join us in welcoming ${name} to ${company}!\n\n${first} is joining us${role ? ` as ${an(role)} ${role}` : ''}, and we're excited about the energy and ideas they'll bring to the team.\n\nWelcome aboard, ${first}! 🚀\n\n${tag} #Welcome #NewJoiner #TeamGrowth`,
      ({ first, name, role, tag }) =>
        `Our team just got bigger! 🙌\n\nSay hello to ${name}${role ? `, our newest ${role}` : ''}. We can't wait to learn from you and build great things together.\n\nHere's to new beginnings, ${first}! ✨\n\n${tag} #WelcomeToTheTeam #NewBeginnings #Teamwork`,
      ({ first, company, tag }) =>
        `Welcome to the family, ${first}! 💙\n\nWe're thrilled to have you at ${company}. Here's to a fantastic journey ahead.\n\n${tag} #Welcome #NewJoiner`,
    ],
  },
  birthday: {
    id: 'birthday', label: 'Birthday', description: 'Birthday wishes', emoji: '🎂',
    defaultHeadline: 'Happy Birthday',
    defaultSubline: 'Wishing you a day full of joy, laughter and sweet surprises. May this new year bring you good health, success and many happy moments!',
    tagline: 'Wishing You Joy & Success',
    defaultBg: 'sunset', defaultDecor: 'confetti', defaultLayout: 'centered',
    aiBrief: 'Birthday wishes for a team member',
    aiAngles: '1) heartfelt wishes, 2) fun and light-hearted, 3) appreciation for what they bring to the team. Never mention or guess their age.',
    captions: [
      ({ first, tag }) =>
        `🎂 Happy Birthday, ${first}! 🎉\n\nWishing you a day full of joy, laughter and cake. Thank you for everything you bring to the team every day.\n\nHave an amazing year ahead!\n\n${tag} #HappyBirthday #Celebration`,
      ({ name, company, tag }) =>
        `Another year, another reason to celebrate! 🥳\n\nThe whole ${company} family wishes ${name} a very happy birthday. May this year bring you success, happiness and everything you're hoping for.\n\n${tag} #BirthdayWishes #Celebration`,
      ({ first, tag }) =>
        `Happy Birthday, ${first}! 🎈 Enjoy your special day, you've earned it! 💫\n\n${tag} #HappyBirthday`,
    ],
  },
  anniversary: {
    id: 'anniversary', label: 'Work Anniversary', description: 'Years at the company', emoji: '🎊', needsBadge: true, badgeFromJoining: true,
    defaultHeadline: 'Work Anniversary',
    defaultSubline: "Thank you for your dedication, hard work and positive spirit. Here's to celebrating another year of success and many more milestones together!",
    tagline: 'Thank You For Your Dedication',
    defaultBg: 'purple', defaultDecor: 'burst', defaultLayout: 'centered',
    aiBrief: "Celebrating a team member's work anniversary at the company",
    aiAngles: '1) gratitude for the journey, 2) celebrating growth and commitment, 3) short and punchy congratulations. Mention years ONLY if given in the details.',
    captions: [
      ({ first, years, company, tag }) =>
        `🎊 Work Anniversary, ${first}!\n\n${years ? `Today marks ${years} with ${company}.` : `Today we celebrate your journey with ${company}.`} Thank you for your dedication, hard work and the positivity you bring every single day.\n\nHere's to many more milestones together! 🚀\n\n${tag} #WorkAnniversary #Milestone #Teamwork`,
      ({ first, name, years, company, tag }) =>
        `Milestone alert! 🏆\n\nCongratulations to ${name} on ${years ? `completing ${years} at ${company}` : `another year at ${company}`}. Your commitment makes a real difference to our team.\n\nThank you, ${first}! 💙\n\n${tag} #WorkAnniversary #ThankYou`,
      ({ first, years, company, tag }) =>
        `Cheers to you, ${first}! 🥂 ${years ? `${cap(years)} at ${company}` : 'Another year of great work'}, and we're so glad you're part of the team. Work Anniversary!\n\n${tag} #WorkAnniversary`,
    ],
  },
  marriage: {
    id: 'marriage', label: 'Marriage Anniversary', description: 'Wedding milestone', emoji: '💍', needsBadge: true,
    defaultHeadline: 'Marriage Anniversary',
    defaultSubline: 'Wishing you both a lifetime of love, laughter and togetherness. May every year bring you closer and fill your home with happiness and peace.',
    tagline: 'Wishing You Love & Happiness',
    defaultBg: 'rose', defaultDecor: 'rings', defaultLayout: 'centered',
    aiBrief: "Wishing a team member a happy marriage anniversary. Keep it warm, respectful and personal-but-professional. Do not invent the spouse's name.",
    aiAngles: '1) heartfelt wishes for love and happiness, 2) celebrating togetherness and the journey, 3) short and elegant greeting. Mention years of marriage ONLY if given in the details.',
    captions: [
      ({ first, name, years, company, tag }) =>
        `💍 Happy Marriage Anniversary, ${name}!\n\n${years ? `Celebrating ${years} of love and togetherness.` : 'Celebrating another year of love and togetherness.'} The whole ${company} family wishes you and your partner a lifetime of happiness.\n\nMay the journey ahead be even more beautiful, ${first}! 💖\n\n${tag} #MarriageAnniversary #HappyAnniversary #Celebration`,
      ({ first, years, tag }) =>
        `Love, laughter and a lifetime together! ✨\n\nWishing ${first} a very happy anniversary${years ? ` on completing ${years} of marriage` : ''}. May your bond grow stronger every year.\n\n${tag} #HappyAnniversary #Togetherness`,
      ({ first, tag }) =>
        `Happy Anniversary, ${first}! 🥂 Wishing you and your family endless joy.\n\n${tag} #MarriageAnniversary`,
    ],
  },
  promotion: {
    id: 'promotion', label: 'Promotion', description: 'New role', emoji: '🚀',
    defaultHeadline: 'Congratulations',
    defaultSubline: 'Your hard work, passion and dedication have truly paid off. Wishing you great success and many more achievements in your new role!',
    tagline: 'On Your Well-Deserved Promotion',
    defaultBg: 'royal', defaultDecor: 'burst', defaultLayout: 'centered',
    aiBrief: 'Congratulating a team member on a promotion. The designation given is their NEW role.',
    aiAngles: '1) proud and celebratory, 2) growth and hard work, 3) short and punchy congratulations',
    captions: [
      ({ first, name, role, company, tag }) =>
        `🚀 Congratulations, ${first}!\n\n${name} has been promoted${role ? ` to ${role}` : ''} at ${company}. Your hard work and growth are an inspiration to all of us.\n\nProud of you and excited for what's next! 🌟\n\n${tag} #Promotion #CareerGrowth #Congratulations`,
      ({ first, role, tag }) =>
        `Growth deserves a celebration! 📈\n\nA big congratulations to ${first}${role ? ` on the new role of ${role}` : ' on a well-deserved promotion'}. Keep shining!\n\n${tag} #Promotion #Congratulations`,
      ({ first, tag }) =>
        `Congratulations on the promotion, ${first}! 👏 Well deserved!\n\n${tag} #Promotion`,
    ],
  },
  achievement: {
    id: 'achievement', label: 'Achievement', description: 'Wins & milestones', emoji: '🏅',
    defaultHeadline: 'Congratulations',
    defaultSubline: 'Your effort and commitment inspire the whole team. Well done on this wonderful achievement, and thank you for setting such a high standard!',
    tagline: 'On Your Achievement',
    defaultBg: 'emerald', defaultDecor: 'confetti', defaultLayout: 'centered',
    aiBrief: 'Congratulating a team member on an achievement. Do not invent what the achievement was unless given in the details.',
    aiAngles: '1) proud and celebratory, 2) inspiring the rest of the team, 3) short and punchy congratulations',
    captions: [
      ({ first, name, tag }) =>
        `🏆 Celebrating ${name}!\n\nGreat work, ${first}! Your effort and commitment inspire the whole team. Congratulations on this achievement, and thank you for setting such a high bar.\n\n${tag} #Achievement #Proud #Teamwork`,
      ({ first, company, tag }) =>
        `Well done, ${first}! 👏\n\nAt ${company}, we celebrate every win. Congratulations on your achievement. We're proud to have you on the team.\n\n${tag} #Congratulations #Success`,
      ({ first, tag }) =>
        `Congratulations, ${first}! 🎉 Proud of you!\n\n${tag} #Achievement`,
    ],
  },
  spotlight: {
    // Hidden for now. Remove `enabled: false` to bring it back.
    id: 'spotlight', label: 'Spotlight', description: 'Appreciation', emoji: '⭐', enabled: false,
    defaultHeadline: 'Employee Spotlight',
    defaultSubline: 'Thank you for your dedication and the energy you bring every day. You make our team stronger and our workplace a better place!',
    tagline: 'Celebrating Our People',
    defaultBg: 'midnight', defaultDecor: 'rings', defaultLayout: 'split',
    aiBrief: 'Appreciating and spotlighting a team member',
    aiAngles: '1) recognition of their dedication, 2) what makes the team stronger, 3) short thank-you note. Do not invent specific achievements.',
    captions: [
      ({ first, name, role, company, tag }) =>
        `⭐ Employee Spotlight: ${name}${role ? `, ${role}` : ''}\n\nBehind every great team are great people, and ${first} is one of them. Thank you for your dedication and the energy you bring to ${company} every day.\n\n${tag} #EmployeeSpotlight #TeamAppreciation`,
      ({ first, name, company, tag }) =>
        `Meet ${name}! 🌟\n\nWe're shining a light on ${first} today to say thank you. Your hard work and positive attitude make ${company} a better place.\n\n${tag} #Spotlight #Gratitude`,
      ({ first, tag }) =>
        `Thank you, ${first}! 💙 You make our team stronger every day.\n\n${tag} #EmployeeSpotlight`,
    ],
  },
  farewell: {
    id: 'farewell', label: 'Farewell', description: 'Goodbye & best wishes', emoji: '💙',
    defaultHeadline: 'Farewell & Best Wishes',
    defaultSubline: 'Thank you for all your contributions and the wonderful memories. You will be missed, and we wish you great success in everything ahead!',
    tagline: 'Best Wishes For Your Future',
    defaultBg: 'rose', defaultDecor: 'none', defaultLayout: 'centered',
    aiBrief: 'A warm farewell for a team member who is leaving the company. Do not guess the reason for leaving.',
    aiAngles: '1) grateful and warm, 2) wishing them success ahead, 3) short and heartfelt goodbye',
    captions: [
      ({ first, name, role, company, tag }) =>
        `Farewell, ${first}! 💙\n\nToday we say goodbye to ${name}${role ? `, ${role}` : ''}. Thank you for your contributions and the memories at ${company}. You'll be missed.\n\nWishing you all the very best for what comes next! 🌟\n\n${tag} #Farewell #ThankYou #GoodLuck`,
      ({ first, tag }) =>
        `Once part of the team, always part of the family. 🤝\n\nThank you for everything, ${first}. We wish you success and happiness in your next chapter.\n\n${tag} #Farewell #BestWishes`,
      ({ first, company, tag }) =>
        `Goodbye and good luck, ${first}! 🌈 Thank you for being part of ${company}.\n\n${tag} #Farewell`,
    ],
  },
}

// Only enabled occasions are shown in the picker.
export const OCCASION_LIST = Object.values(OCCASIONS).filter((o) => o.enabled !== false)

/* ---------------- Captions helpers ---------------- */

export const PLATFORM_LIMITS: Record<string, number> = {
  facebook: 1000, instagram: 1000, linkedin: 1000, threads: 500, bluesky: 300,
  mastodon: 500, devto: 5000, hashnode: 5000, google_business: 1500, google_chat: 4096,
}

export function captionLimit(platforms: string[]) {
  const limits = platforms.map((p) => PLATFORM_LIMITS[p]).filter(Boolean)
  return limits.length ? Math.min(...limits) : 1000
}

export function buildCaptionContext(name: string, designation: string, years: string): CaptionContext {
  const n = name.trim() || 'Team Member'
  return {
    name: n,
    first: n.split(/\s+/)[0],
    role: designation.trim(),
    years,
    company: COMPANY,
    tag: '#' + COMPANY.replace(/[^A-Za-z0-9]/g, ''),
  }
}

// RegExp built from a string so older TS targets don't reject \p{...}.
const EMOJI_RE = new RegExp('[\\p{Extended_Pictographic}\\u200d\\ufe0f]', 'gu')

export function applyCaptionOptions(text: string, o: { emoji: boolean; hashtags: boolean }) {
  let t = text
  if (!o.hashtags) {
    t = t.split('\n').filter((l) => !l.trim().startsWith('#')).join('\n')
  }
  if (!o.emoji) {
    t = t.replace(EMOJI_RE, '').replace(/[ \t]+\n/g, '\n').replace(/ {2,}/g, ' ')
  }
  return t.replace(/\n{3,}/g, '\n\n').trim()
}

/* ---------------- Ready-made templates + contact ---------------- */

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.antheminfotech.com'
export const SITE_LABEL = SITE_URL.replace(/^https?:\/\//, '').replace(/\/$/, '')
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'info@antheminfotech.com'

export type TemplateId = 'classic' | 'corporate' | 'sky' | 'ribbon' | 'gold' | 'cream' | 'navy' | 'ember' | 'bluesplit' | 'blueframe' | 'bluecard' | 'lantern' | 'bauble' | 'skyarch' | 'skyfade' | 'skycircle' | 'skycutout' | 'skypolaroid'

export type LogoId = 'logo_1' | 'logo_2'
export const LOGO_OPTIONS: LogoId[] = ['logo_1', 'logo_2']

export interface TemplateDef {
  id: TemplateId
  label: string
  hint: string
  bg: string
  accent: string
  frame: 'circle' | 'diamond' | 'square' | 'round'
  occasions: OccasionId[] | 'all' // which occasions can use this template
  defaultLogo?: LogoId // falls back to logo_1
}

// New template? Add one entry here. `occasions` controls where it is offered.
export const TEMPLATE_LIST: TemplateDef[] = [
  // { id: 'classic', label: 'Classic', hint: 'Choose your own colours', bg: 'linear-gradient(160deg,#0F2A5C,#0E7490)', accent: '#5EEAD4', frame: 'round', occasions: 'all' },
  { id: 'corporate', label: 'Corporate Blue', hint: 'White with blue bar', bg: 'linear-gradient(135deg,#FFFFFF,#DCE6F2)', accent: '#1E6FBF', frame: 'circle', occasions: ['anniversary'], defaultLogo: 'logo_2' },
  // { id: 'sky', label: 'Confetti Sky', hint: 'Bright confetti banner', bg: 'linear-gradient(160deg,#D6ECFC,#8EC5F0)', accent: '#0B5CA8', frame: 'diamond', occasions: ['welcome', 'birthday', 'anniversary', 'farewell'] },
  { id: 'bluesplit', label: 'Blue Split', hint: 'Photo right, bold title', bg: 'linear-gradient(160deg,#1F4E6B,#152A6E)', accent: '#FFFDF0', frame: 'round', occasions: 'all', defaultLogo: 'logo_1' },
  { id: 'ribbon', label: 'Orange Ribbon', hint: 'Photo card + navy band', bg: 'linear-gradient(160deg,#F2F7FF,#D9E7FF)', accent: '#FDA11D', frame: 'square', occasions: ['anniversary'] },
  { id: 'gold', label: 'Black & Gold', hint: 'Premium dark look', bg: '#0A0A0A', accent: '#E5C468', frame: 'circle', occasions: ['birthday'] },
  { id: 'cream', label: 'Cream Balloons', hint: 'Warm, best in Portrait', bg: 'linear-gradient(160deg,#FCF4EA,#EBD7C0)', accent: '#4A2B20', frame: 'circle', occasions: ['birthday'] },
  { id: 'navy', label: 'Navy Celebration', hint: 'Deep blue, balloons & gold', bg: 'linear-gradient(160deg,#0A1840,#1B3A8A)', accent: '#E5C468', frame: 'circle', occasions: ['birthday', 'marriage'] },
  { id: 'ember', label: 'Midnight Orange', hint: 'Dark navy, orange ring & dots', bg: '#030B2F', accent: '#E2530F', frame: 'circle', occasions: 'all' },
  { id: 'blueframe', label: 'Blue Wave', hint: 'Curved header, round photo', bg: 'linear-gradient(180deg,#1D5FAE 55%,#FFFFFF 55%)', accent: '#9DD1FF', frame: 'circle', occasions: ['welcome', 'promotion', 'achievement', 'farewell'], defaultLogo: 'logo_2' },
  { id: 'bluecard', label: 'Blue Card', hint: 'Card with round photo', bg: '#0B3A75', accent: '#5EB3F6', frame: 'circle', occasions: ['welcome', 'promotion', 'achievement', 'farewell'], defaultLogo: 'logo_1' },
  { id: 'lantern', label: 'Lantern Night', hint: 'Warm lights, centered', bg: 'linear-gradient(160deg,#0A1238,#182660)', accent: '#E5C468', frame: 'circle', occasions: ['birthday', 'marriage'] },
  { id: 'bauble', label: 'Golden Baubles', hint: 'Festive navy & gold', bg: 'linear-gradient(160deg,#0B1027,#1A2450)', accent: '#E5C468', frame: 'circle', occasions: ['birthday', 'marriage'] },
  { id: 'skyarch', label: 'Festive Garland', hint: 'Flags, balloons, waves', bg: 'radial-gradient(circle,#FFFFFF,#9FD2FF)', accent: '#F0644B', frame: 'circle', occasions: 'all', defaultLogo: 'logo_2' },
  { id: 'skyfade', label: 'Diagonal Studio', hint: 'Navy slant, tall photo', bg: 'linear-gradient(105deg,#E3F3FF 55%,#0A2A66 55%)', accent: '#F2B93B', frame: 'round', occasions: 'all', defaultLogo: 'logo_2' },
  { id: 'skycircle', label: 'Arch Frame', hint: 'Arched photo, navy footer', bg: 'radial-gradient(circle,#FFFFFF,#9FD2FF)', accent: '#D9A32E', frame: 'round', occasions: 'all', defaultLogo: 'logo_2' },
  { id: 'skycutout', label: 'Free Cutout', hint: 'Background removed photo', bg: 'radial-gradient(circle,#FFFFFF,#9FD2FF)', accent: '#D9A32E', frame: 'square', occasions: 'all', defaultLogo: 'logo_2' },
  { id: 'skypolaroid', label: 'Polaroid', hint: 'Photo card with name', bg: 'linear-gradient(180deg,#FFFFFF,#AEDFEA)', accent: '#1D8FE1', frame: 'square', occasions: 'all', defaultLogo: 'logo_1' },
]

// Fixed defaults. They never follow the occasion; they change only when the user picks something.
export const DEFAULT_TEMPLATE: TemplateId = 'bluesplit'
export const DEFAULT_LAYOUT: LayoutId = 'centered'
export const DEFAULT_DECOR: DecorId = 'rings'
export const DEFAULT_BG_ID: string = BG_THEME_LIST[0].id

export const templatesForOccasion = (id: OccasionId) =>
  TEMPLATE_LIST.filter((t) => t.occasions === 'all' || t.occasions.includes(id))

export const isTemplateAvailable = (t: TemplateId, id: OccasionId) =>
  templatesForOccasion(id).some((x) => x.id === t)

export const defaultLogoFor = (t: TemplateId): LogoId =>
  TEMPLATE_LIST.find((x) => x.id === t)?.defaultLogo ?? 'logo_1'

// Big script word used by the ready-made templates
export const OCCASION_SCRIPT: Record<OccasionId, string> = {
  welcome: 'Welcome', birthday: 'Happy Birthday', anniversary: 'Congratulations', marriage: 'Congratulations',
  promotion: 'Congratulations', achievement: 'Congratulations', spotlight: 'Our Star', farewell: 'Farewell',
}