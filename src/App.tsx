import { useEffect, useRef, useState } from 'react'
import { loadTasks, newId, saveTasks, type Task, type TasksByDay } from './storage'
import {
  addDays, formatMonth, formatShort, formatTime, formatWeekday, fromKey, relativeLabel, todayKey, weekOf,
} from './dates'
import { Check, ChevronLeft, ChevronRight, Home, Plus, Trash, Arrow } from './icons'

const SEGMENTS = 6

function greeting() {
  const h = new Date().getHours()
  if (h < 5) return 'Доброї ночі'
  if (h < 12) return 'Доброго ранку'
  if (h < 18) return 'Добрий день'
  return 'Добрий вечір'
}

function tasksWord(n: number) {
  const a = n % 10, b = n % 100
  if (a === 1 && b !== 11) return 'задача'
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return 'задачі'
  return 'задач'
}

export default function App() {
  const [data, setData] = useState<TasksByDay>(loadTasks)
  const [today, setToday] = useState(todayKey)
  const [day, setDay] = useState(todayKey)
  const [draft, setDraft] = useState('')
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const touchX = useRef<number | null>(null)
  const addInput = useRef<HTMLInputElement>(null)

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
  const active = tasks.filter((t) => !t.done).sort((a, b) => a.createdAt - b.createdAt)
  const done = tasks.filter((t) => t.done).sort((a, b) => a.createdAt - b.createdAt)
  const pct = tasks.length ? Math.round((done.length / tasks.length) * 100) : 0
  const filledSegments = Math.round((pct / 100) * SEGMENTS)
  const week = weekOf(day)
  const isToday = day === today
  const rel = relativeLabel(day)

  const updateDay = (key: string, fn: (list: Task[]) => Task[]) =>
    setData((prev) => ({ ...prev, [key]: fn(prev[key] ?? []) }))

  const openAdd = () => {
    setAdding(true)
    // Focus synchronously inside the tap so iOS shows the keyboard.
    addInput.current?.focus()
  }

  const addTask = (e: React.FormEvent) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    updateDay(day, (list) => [...list, { id: newId(), text, done: false, createdAt: Date.now() }])
    setDraft('')
  }

  const toggle = (id: string) =>
    updateDay(day, (list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))

  const remove = (id: string) => {
    updateDay(day, (list) => list.filter((t) => t.id !== id))
    setEditingId(null)
  }

  const rename = (id: string, text: string) => {
    const value = text.trim()
    if (value) updateDay(day, (list) => list.map((t) => (t.id === id ? { ...t, text: value } : t)))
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
    if (touchX.current === null || editingId || adding) return
    const dx = e.changedTouches[0].clientX - touchX.current
    touchX.current = null
    if (Math.abs(dx) > 70) setDay((d) => addDays(d, dx < 0 ? 1 : -1))
  }

  let subtitle: string
  if (!tasks.length) subtitle = isToday ? 'Сплануйте свій день' : 'Задач на цей день немає'
  else if (!active.length) subtitle = 'Усі задачі виконано!'
  else if (pct >= 60) subtitle = isToday ? 'Задачі на сьогодні майже виконані!' : 'Майже все виконано!'
  else subtitle = `Залишилось ${active.length} ${tasksWord(active.length)}`

  const renderTask = (t: Task) => (
    <li key={t.id} className={`card${t.done ? ' done' : ''}`}>
      {editingId === t.id ? (
        <>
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
          <button
            className="trash"
            aria-label="Видалити"
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => remove(t.id)}
          >
            <Trash size={20} />
          </button>
        </>
      ) : (
        <>
          <div className="card-body" onClick={() => setEditingId(t.id)}>
            <div className="card-title">{t.text}</div>
            <div className="card-sub">Додано о {formatTime(t.createdAt)}</div>
          </div>
          <button
            className="check"
            aria-label={t.done ? 'Позначити невиконаною' : 'Позначити виконаною'}
            onClick={() => toggle(t.id)}
          >
            {t.done && <Check size={14} />}
          </button>
        </>
      )}
    </li>
  )

  return (
    <div className="app" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <header className="hero">
        <div className="hero-top">
          <span className="date-chip">{formatShort(today)}</span>
          {!isToday && (
            <button className="round-btn" aria-label="До сьогодні" onClick={() => setDay(today)}>
              <Home size={20} />
            </button>
          )}
        </div>
        <h1>{isToday ? greeting() : rel ?? formatWeekday(day)}</h1>
        <p className="subtitle">
          {!isToday && <span className="muted">{formatShort(day)} · </span>}
          {subtitle}
        </p>
        <div className="progress">
          <div className="progress-head">
            <span>Прогрес</span>
            <strong>{pct}%</strong>
          </div>
          <div className="segments">
            {Array.from({ length: SEGMENTS }, (_, i) => (
              <span key={i} className={i < filledSegments ? 'on' : ''} />
            ))}
          </div>
        </div>
      </header>

      <main className="sheet">
        <div className="month-row">
          <h2>{formatMonth(day)}</h2>
          <div className="month-nav">
            <button aria-label="Попередній тиждень" onClick={() => setDay(addDays(day, -7))}>
              <ChevronLeft size={20} />
            </button>
            <button aria-label="Наступний тиждень" onClick={() => setDay(addDays(day, 7))}>
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        <nav className="days">
          {week.map((k) => {
            const list = data[k] ?? []
            const allDone = list.length > 0 && list.every((t) => t.done)
            return (
              <button
                key={k}
                className={`pill${k === day ? ' active' : ''}${k === today ? ' today' : ''}`}
                onClick={() => setDay(k)}
              >
                <span className="num">{fromKey(k).getDate()}</span>
                <span className="wd">{formatWeekday(k)}</span>
                <span className={`dot${list.length ? (allDone ? ' all' : ' has') : ''}`} />
              </button>
            )
          })}
        </nav>

        {day < today && active.length > 0 && (
          <button className="carry" onClick={moveUnfinishedToToday}>
            <span>Перенести незавершені ({active.length}) на сьогодні</span>
            <Arrow size={18} />
          </button>
        )}

        {tasks.length === 0 ? (
          <div className="empty">
            <div className="empty-icon"><Check size={26} /></div>
            <p>Задач поки немає</p>
            <button className="empty-add" onClick={openAdd}>Додати задачу</button>
          </div>
        ) : (
          <>
            {active.length > 0 && (
              <section>
                <h3>В процесі <span className="count">{active.length}</span></h3>
                <ul className="list">{active.map(renderTask)}</ul>
              </section>
            )}
            {done.length > 0 && (
              <section>
                <h3>Виконано <span className="count">{done.length}</span></h3>
                <ul className="list">{done.map(renderTask)}</ul>
              </section>
            )}
            <p className="hint">Торкніться задачі, щоб змінити чи видалити. Свайп перемикає день.</p>
          </>
        )}
      </main>

      <footer className="tabbar">
        <button
          className={`tab${isToday ? ' current' : ''}`}
          aria-label="Сьогодні"
          onClick={() => setDay(today)}
        >
          <Home size={24} />
        </button>
        <button className="fab" aria-label="Додати задачу" onClick={openAdd}>
          <Plus size={26} />
        </button>
      </footer>

      <div className={`backdrop${adding ? ' open' : ''}`} onClick={() => setAdding(false)} />
      <form className={`add-sheet${adding ? ' open' : ''}`} onSubmit={addTask}>
        <div className="add-head">
          <span>Нова задача · {rel ?? formatShort(day)}</span>
          <button type="button" className="link" onClick={() => setAdding(false)}>Готово</button>
        </div>
        <div className="add-row">
          <input
            ref={addInput}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Що потрібно зробити?"
            enterKeyHint="send"
            aria-label="Нова задача"
          />
          <button type="submit" className="fab small" disabled={!draft.trim()} aria-label="Додати">
            <Plus size={22} />
          </button>
        </div>
      </form>
    </div>
  )
}
