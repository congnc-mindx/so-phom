export const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)

export const PALETTE = [
  { bg: '#FF8A5B', fg: '#2a0f05' },
  { bg: '#5CC8FF', fg: '#032030' },
  { bg: '#B6F36B', fg: '#142509' },
  { bg: '#D0A8FF', fg: '#1e0f33' },
  { bg: '#FFD166', fg: '#2b1d00' },
  { bg: '#FF6FA8', fg: '#33061a' },
  { bg: '#4FE3C1', fg: '#03261e' },
  { bg: '#F7F1E3', fg: '#1a1a1a' },
  { bg: '#8FA8FF', fg: '#0c1640' },
  { bg: '#FFA94D', fg: '#2e1500' },
]

/** cột lưới cho danh sách người chơi (tối đa 4 cột, quá thì xuống dòng) */
export const playerCols = (n) => ({ gridTemplateColumns: `repeat(${Math.min(Math.max(n, 1), 4)}, minmax(0,1fr))` })

export const cx = (...a) => a.filter(Boolean).join(' ')

const num = (v) => (Math.round(Math.abs(v) * 10) / 10).toLocaleString('vi-VN')

export function money(k, { sign = true } = {}) {
  if (!k) return '0'
  const s = k > 0 ? (sign ? '+' : '') : '−'
  return `${s}${num(k)}k`
}

export const vnd = (k) => `${Math.round(Math.abs(k) * 1000).toLocaleString('vi-VN')}đ`

export const tone = (k) => (k > 0 ? 'text-win' : k < 0 ? 'text-lose' : 'text-white/45')

export function fmtDate(iso, opts = { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }) {
  if (!iso) return ''
  const d = new Date(`${iso}T00:00:00`)
  const s = d.toLocaleDateString('vi-VN', opts)
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export const fmtTime = (ts) =>
  new Date(ts).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })

export function todayISO() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

export function haptic(ms = 8) {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* noop */
  }
}

export function initials(name = '') {
  const w = name.trim().split(/\s+/).filter(Boolean)
  if (!w.length) return '?'
  if (w.length === 1) return w[0].slice(0, 2).toUpperCase()
  return (w[w.length - 1][0] || '').toUpperCase()
}

export function download(filename, text) {
  const blob = new Blob([text], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
