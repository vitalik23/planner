import type { Task } from './storage'

export function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export function fromMinutes(total: number) {
  const t = ((total % 1440) + 1440) % 1440
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

export function formatDuration(min: number) {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (!h) return `${m} хв`
  if (!m) return `${h} год`
  return `${h} год ${m} хв`
}

/** Length of a task in minutes, from its slot or its duration. */
export function taskMinutes(t: Task) {
  if (t.start && t.end) return Math.max(0, toMinutes(t.end) - toMinutes(t.start))
  return t.duration ?? 0
}

/** Next half hour from now, e.g. 08:55 -> 09:00. */
export function nextSlot() {
  const d = new Date()
  const mins = d.getHours() * 60 + d.getMinutes()
  return fromMinutes(Math.ceil(mins / 30) * 30)
}

/** Tasks with a start time first (by time), then the rest by creation. */
export function byTime(a: Task, b: Task) {
  if (a.start && b.start) return toMinutes(a.start) - toMinutes(b.start) || a.createdAt - b.createdAt
  if (a.start) return -1
  if (b.start) return 1
  return a.createdAt - b.createdAt
}
