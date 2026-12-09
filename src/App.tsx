import { useEffect, useRef, useState } from 'react'
import { loadTasks, newId, saveTasks, type Task, type TasksByDay } from './storage'
import {
  addDays, formatMonth, formatShort, formatWeekday, fromKey, relativeLabel, todayKey, weekOf,
} from './dates'
import { Check, ChevronLeft, ChevronRight, Clock, Home, Plus, Arrow } from './icons'
import TaskSheet, { type TaskInput } from './TaskSheet'
import { byTime, formatDuration, taskMinutes } from './time'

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
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [toast, setToast] = useState<{ text: string; day: string } | null>(null)
  const touchX = useRef<number | null>(null)
  const addInput = useRef<HTMLInputElement>(null)

  useEffect(() => saveTasks(data), [data])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(t)
  }, [toast])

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
  const active = tasks.filter((t) => !t.done).sort(byTime)
  const done = tasks.filter((t) => t.done).sort(byTime)
  const activeMinutes = active.reduce((sum, t) => sum + taskMinutes(t), 0)
  const editing = tasks.find((t) => t.id === editingId) ?? null
  const pct = tasks.length ? Math.round((done.length / tasks.length) * 100) : 0
  const filledSegments = Math.round((pct / 100) * SEGMENTS)
  const week = weekOf(day)
  const isToday = day === today
  const rel = relativeLabel(day)

  const updateDay = (key: string, fn: (list: Task[]) => Task[]) =>
    setData((prev) => ({ ...prev, [key]: fn(prev[key] ?? []) }))

  const openAdd = () => {
    setEditingId(null)
    setSheetOpen(true)
    // Focus synchronously inside the tap so iOS shows the keyboard.
    addInput.current?.focus()
  }

  const openEdit = (id: string) => {
    setEditingId(id)
    setSheetOpen(true)
  }

  const closeSheet = () => {
    setSheetOpen(false)
    addInput.current?.blur()
  }

  const saveTask = (input: TaskInput, date: string) => {
    // Drop old timing fields so a task has either a duration or a slot.
    const timing = { note: input.note, duration: input.duration, start: input.start, end: input.end }
    const label = relativeLabel(date)?.toLowerCase() ?? formatShort(date)
    if (editingId) {
      if (date === day) {
        updateDay(day, (list) => list.map((t) => (t.id === editingId ? { ...t, text: input.text, ...timing } : t)))
      } else {
        // Move: take the task off this day and append it to the chosen one.
        setData((prev) => {
          const task = (prev[day] ?? []).find((t) => t.id === editingId)
          if (!task) return prev
          return {
            ...prev,
            [day]: (prev[day] ?? []).filter((t) => t.id !== editingId),
            [date]: [...(prev[date] ?? []), { ...task, text: input.text, ...timing, createdAt: Date.now() }],
          }
        })
        setToast({ text: `Перенесено на ${label}`, day: date })
      }
      closeSheet()
    } else {
      updateDay(date, (list) => [...list, { id: newId(), text: input.text, done: false, createdAt: Date.now(), ...timing }])
      if (date !== day) setToast({ text: `Додано на ${label}`, day: date })
    }
  }

  const toggle = (id: string) =>
    updateDay(day, (list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))

  const removeEditing = () => {
    updateDay(day, (list) => list.filter((t) => t.id !== editingId))
    closeSheet()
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
    if (touchX.current === null || sheetOpen) return
    const dx = e.changedTouches[0].clientX - touchX.current
    touchX.current = null
    if (Math.abs(dx) > 70) setDay((d) => addDays(d, dx < 0 ? 1 : -1))
  }

  let subtitle: string
  if (!tasks.length) subtitle = isToday ? 'Сплануйте свій день' : 'Задач на цей день немає'
  else if (!active.length) subtitle = 'Усі задачі виконано!'
  else if (pct >= 60) subtitle = isToday ? 'Задачі на сьогодні майже виконані!' : 'Майже все виконано!'
  else subtitle = `Залишилось ${active.length} ${tasksWord(active.length)}`

  const timeLabel = (t: Task) => {
    if (t.start && t.end) return `${t.start} – ${t.end} · ${formatDuration(taskMinutes(t))}`
    if (t.duration) return formatDuration(t.duration)
    return null
  }

  const renderTask = (t: Task) => (
    <li key={t.id} className={`card${t.done ? ' done' : ''}${t.start ? ' timed' : ''}`}>
      <div className="card-body" onClick={() => openEdit(t.id)}>
        <div className="card-title">{t.text}</div>
        {t.note && <div className="card-note">{t.note}</div>}
        {timeLabel(t) && (
          <div className="card-sub">
            <Clock size={13} />
            {timeLabel(t)}
          </div>
        )}
      </div>
      <button
        className="check"
        aria-label={t.done ? 'Позначити невиконаною' : 'Позначити виконаною'}
        onClick={() => toggle(t.id)}
      >
        {t.done && <Check size={14} />}
      </button>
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
                <h3>
                  В процесі <span className="count">{active.length}</span>
                  {activeMinutes > 0 && <span className="total">{formatDuration(activeMinutes)}</span>}
                </h3>
                <ul className="list">{active.map(renderTask)}</ul>
              </section>
            )}
            {done.length > 0 && (
              <section>
                <h3>Виконано <span className="count">{done.length}</span></h3>
                <ul className="list">{done.map(renderTask)}</ul>
              </section>
            )}
            <p className="hint">Торкніться задачі, щоб змінити, перенести на інший день чи видалити. Свайп перемикає день.</p>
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

      {toast && (
        <div className="toast" role="status">
          <span>{toast.text}</span>
          <button
            onClick={() => {
              setDay(toast.day)
              setToast(null)
            }}
          >
            Відкрити
          </button>
        </div>
      )}

      <TaskSheet
        open={sheetOpen}
        task={editing}
        day={day}
        today={today}
        onClose={closeSheet}
        onSave={saveTask}
        onDelete={removeEditing}
        inputRef={addInput}
      />
    </div>
  )
}
