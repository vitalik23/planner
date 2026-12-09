export function toKey(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function fromKey(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key: string, n: number) {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

export function todayKey() {
  return toKey(new Date())
}

/** Monday-based week containing the given day. */
export function weekOf(key: string) {
  const d = fromKey(key)
  const offset = (d.getDay() + 6) % 7
  const monday = addDays(key, -offset)
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

const longFmt = new Intl.DateTimeFormat('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' })
const shortDay = new Intl.DateTimeFormat('uk-UA', { weekday: 'short' })

export function formatLong(key: string) {
  const s = longFmt.format(fromKey(key))
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function formatWeekday(key: string) {
  return shortDay.format(fromKey(key)).replace('.', '')
}

export function relativeLabel(key: string) {
  const t = todayKey()
  if (key === t) return 'Сьогодні'
  if (key === addDays(t, 1)) return 'Завтра'
  if (key === addDays(t, -1)) return 'Вчора'
  return null
}

const monthFmt = new Intl.DateTimeFormat('uk-UA', { month: 'long', year: 'numeric' })
export function formatMonth(key: string) {
  const s = monthFmt.format(fromKey(key)).replace(' р.', '')
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const timeFmt = new Intl.DateTimeFormat('uk-UA', { hour: '2-digit', minute: '2-digit' })
export function formatTime(ts: number) {
  return timeFmt.format(new Date(ts))
}

const shortDate = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long' })
export function formatShort(key: string) {
  return shortDate.format(fromKey(key))
}
