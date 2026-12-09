import { useEffect, useRef, useState } from 'react'
import { loadTasks, newId, saveTasks, type Task, type TasksByDay } from './storage'
import { addDays, formatLong, formatWeekday, fromKey, relativeLabel, todayKey, weekOf } from './dates'

export default function App() {
  const [data, setData] = useState<TasksByDay>(loadTasks)
  const [today, setToday] = useState(todayKey)
  const [day, setDay] = useState(todayKey)
  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const touchX = useRef<number | null>(null)

  useEffect(() => saveTasks(data), [data])

  // Keep "today" correct when the app stays open past midnight.
  useEffect(() => {
    const check = () => {
      const t = todayKey()
      setToday((prev) => {
        if (prev !== t) setDay((d) => (d === prev ? t : d))
        return t
      })
    }
    document.addEventListener('visibilitychange', check)
    const timer = setInterval(check, 60_000)
    return () => {
      document.removeEventListener('visibilitychange', check)
      clearInterval(timer)
    }
  }, [])

  const tasks = data[day] ?? []
  const sorted = [...tasks].sort((a, b) => Number(a.done) - Number(b.done) || a.createdAt - b.createdAt)
  const doneCount = tasks.filter((t) => t.done).length
  const unfinished = tasks.length - doneCount
  const week = weekOf(day)

  const updateDay = (key: string, fn: (list: Task[]) => Task[]) =>
    setData((prev) => ({ ...prev, [key]: fn(prev[key] ?? []) }))

  const addTask = (e: React.FormEvent) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    updateDay(day, (list) => [...list, { id: newId(), text, done: false, createdAt: Date.now() }])
    setDraft('')
  }

  const toggle = (id: string) =>
    updateDay(day, (list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))

  const remove = (id: string) => updateDay(day, (list) => list.filter((t) => t.id !== id))

  const rename = (id: string, text: string) => {
    const value = text.trim()
    if (!value) remove(id)
    else updateDay(day, (list) => list.map((t) => (t.id === id ? { ...t, text: value } : t)))
    setEditingId(null)
  }

  const moveUnfinishedToToday = () => {
    setData((prev) => {
      const from = prev[day] ?? []
      const moving = from.filter((t) => !t.done)
      const now = Date.now()
      return {
        ...prev,
        [day]: from.filter((t) => t.done),
        [today]: [...(prev[today] ?? []), ...moving.map((t, i) => ({ ...t, createdAt: now + i }))],
      }
    })
    setDay(today)
  }

  const onTouchStart = (e: React.TouchEvent) => (touchX.current = e.touches[0].clientX)
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null || editingId) return
    const dx = e.changedTouches[0].clientX - touchX.current
    touchX.current = null
    if (Math.abs(dx) > 70) setDay((d) => addDays(d, dx < 0 ? 1 : -1))
  }

  const rel = relativeLabel(day)
  const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0

  return (
    <div className="app" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <header className="header">
        <div className="title-row">
          <button className="icon-btn" aria-label="Попередній день" onClick={() => setDay(addDays(day, -1))}>
            ‹
          </button>
          <div className="title">
            <div className="rel">{rel ?? formatWeekday(day)}</div>
            <h1>{formatLong(day)}</h1>
          </div>
          <button className="icon-btn" aria-label="Наступний день" onClick={() => setDay(addDays(day, 1))}>
            ›
          </button>
        </div>

        <nav className="week">
          {week.map((k) => {
            const list = data[k] ?? []
            const allDone = list.length > 0 && list.every((t) => t.done)
            return (
              <button
                key={k}
                className={`day${k === day ? ' active' : ''}${k === today ? ' today' : ''}`}
                onClick={() => setDay(k)}
              >
                <span className="wd">{formatWeekday(k)}</span>
                <span className="num">{fromKey(k).getDate()}</span>
                <span className={`dot${list.length ? (allDone ? ' done' : ' has') : ''}`} />
              </button>
            )
          })}
        </nav>

        {day !== today && (
          <button className="link-btn" onClick={() => setDay(today)}>
            Повернутися до сьогодні
          </button>
        )}
      </header>

      <main className="main">
        <form className="add" onSubmit={addTask}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Нова задача…"
            enterKeyHint="done"
            aria-label="Нова задача"
          />
          <button type="submit" disabled={!draft.trim()} aria-label="Додати">
            +
          </button>
        </form>

        {tasks.length > 0 && (
          <div className="progress">
            <div className="bar">
              <div className="fill" style={{ width: `${pct}%` }} />
            </div>
            <span>
              {doneCount} з {tasks.length}
            </span>
          </div>
        )}

        {day < today && unfinished > 0 && (
          <button className="carry" onClick={moveUnfinishedToToday}>
            Перенести незавершені ({unfinished}) на сьогодні
          </button>
        )}

        {tasks.length === 0 ? (
          <p className="empty">На цей день задач немає. Додайте першу вище.</p>
        ) : (
          <ul className="list">
            {sorted.map((t) => (
              <li key={t.id} className={t.done ? 'done' : ''}>
                <button
                  className="check"
                  aria-label={t.done ? 'Позначити невиконаною' : 'Позначити виконаною'}
                  onClick={() => toggle(t.id)}
                >
                  {t.done ? '✓' : ''}
                </button>
                {editingId === t.id ? (
                  <input
                    className="edit"
                    defaultValue={t.text}
                    autoFocus
                    enterKeyHint="done"
                    onBlur={(e) => rename(t.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur()
                      if (e.key === 'Escape') setEditingId(null)
                    }}
                  />
                ) : (
                  <span className="text" onClick={() => setEditingId(t.id)}>
                    {t.text}
                  </span>
                )}
                <button className="del" aria-label="Видалити" onClick={() => remove(t.id)}>
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="hint">Натисніть на задачу, щоб змінити. Свайп вліво чи вправо перемикає день.</p>
      </main>
    </div>
  )
}
