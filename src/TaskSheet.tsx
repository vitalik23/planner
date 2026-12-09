import { useState } from 'react'
import type { Task } from './storage'
import { formatDuration, fromMinutes, nextSlot, toMinutes } from './time'
import { Calendar, Minus, Plus, Trash } from './icons'
import { addDays, formatShort, relativeLabel } from './dates'

export type TaskInput = Pick<Task, 'text' | 'note' | 'duration' | 'start' | 'end'>
type Mode = 'none' | 'duration' | 'time'

const PRESETS = [15, 30, 45, 60, 90, 120]

type Props = {
  open: boolean
  /** Task being edited, or null when adding. */
  task: Task | null
  /** Day currently shown; the sheet's date starts here. */
  day: string
  today: string
  onClose: () => void
  /** `date` is the day the task should end up on. */
  onSave: (input: TaskInput, date: string) => void
  onDelete: () => void
  inputRef: React.RefObject<HTMLInputElement | null>
}

export default function TaskSheet({ open, task, day, today, onClose, onSave, onDelete, inputRef }: Props) {
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const [mode, setMode] = useState<Mode>('none')
  const [duration, setDuration] = useState(30)
  const [start, setStart] = useState(nextSlot)
  const [end, setEnd] = useState(() => fromMinutes(toMinutes(nextSlot()) + 60))
  const [date, setDate] = useState(day)
  const [wasOpen, setWasOpen] = useState(false)

  // Reset the form each time the sheet opens (state adjusted during render).
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setDate(day)
      if (task) {
        setText(task.text)
        setNote(task.note ?? '')
        if (task.start && task.end) {
          setMode('time')
          setStart(task.start)
          setEnd(task.end)
        } else if (task.duration) {
          setMode('duration')
          setDuration(task.duration)
        } else {
          setMode('none')
        }
      } else {
        setText('')
        setNote('')
        const s = nextSlot()
        setStart(s)
        setEnd(fromMinutes(toMinutes(s) + 60))
      }
    }
  }

  const slotMinutes = toMinutes(end) - toMinutes(start)
  const timeValid = Boolean(start && end) && slotMinutes > 0
  const valid = text.trim().length > 0 && (mode === 'none' || (mode === 'duration' ? duration > 0 : timeValid))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!valid) return
    const base = { text: text.trim(), note: note.trim() || undefined }
    onSave(mode === 'none' ? base : mode === 'duration' ? { ...base, duration } : { ...base, start, end }, date)
    if (!task) {
      // Stay open for the next task; a new slot starts where this one ended.
      setText('')
      setNote('')
      if (mode === 'time') {
        setStart(end)
        setEnd(fromMinutes(toMinutes(end) + slotMinutes))
      }
      inputRef.current?.focus()
    }
  }

  const changeStart = (v: string) => {
    if (v && timeValid) setEnd(fromMinutes(toMinutes(v) + slotMinutes))
    setStart(v)
  }

  const tomorrow = addDays(today, 1)
  const moving = Boolean(task) && date !== day
  const dateLabel = relativeLabel(date) ?? formatShort(date)
  const pickerOn = date !== today && date !== tomorrow

  return (
    <>
      <div className={`backdrop${open ? ' open' : ''}`} onClick={onClose} />
      <form className={`add-sheet${open ? ' open' : ''}`} onSubmit={submit}>
        <div className="add-head">
          <span>{task ? 'Редагувати задачу' : `Нова задача · ${dateLabel}`}</span>
          <button type="button" className="link" onClick={onClose}>
            {task ? 'Скасувати' : 'Готово'}
          </button>
        </div>

        <input
          ref={inputRef}
          className="text-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Що потрібно зробити?"
          enterKeyHint="done"
          aria-label="Назва задачі"
        />
        <textarea
          className="note-input"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Опис (необов'язково)"
          rows={2}
          aria-label="Опис задачі"
        />

        <div className="segmented" role="tablist">
          <button type="button" className={mode === 'none' ? 'on' : ''} onClick={() => setMode('none')}>
            Без часу
          </button>
          <button type="button" className={mode === 'duration' ? 'on' : ''} onClick={() => setMode('duration')}>
            Тривалість
          </button>
          <button type="button" className={mode === 'time' ? 'on' : ''} onClick={() => setMode('time')}>
            Час з – до
          </button>
        </div>

        {mode === 'none' ? null : mode === 'duration' ? (
          <div className="duration">
            <div className="stepper">
              <button type="button" aria-label="Менше" onClick={() => setDuration((d) => Math.max(5, d - 5))}>
                <Minus size={18} />
              </button>
              <strong>{formatDuration(duration)}</strong>
              <button type="button" aria-label="Більше" onClick={() => setDuration((d) => Math.min(24 * 60, d + 5))}>
                <Plus size={18} />
              </button>
            </div>
            <div className="chips">
              {PRESETS.map((m) => (
                <button type="button" key={m} className={duration === m ? 'on' : ''} onClick={() => setDuration(m)}>
                  {formatDuration(m)}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="slot">
            <label>
              <span>З</span>
              <input type="time" value={start} onChange={(e) => changeStart(e.target.value)} />
            </label>
            <label>
              <span>До</span>
              <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
            </label>
            <p className={`slot-info${timeValid ? '' : ' error'}`}>
              {timeValid ? `Тривалість: ${formatDuration(slotMinutes)}` : 'Кінець має бути пізніше за початок'}
            </p>
          </div>
        )}

        <div className="date-row">
          <span className="date-label">{task ? 'День' : 'На день'}</span>
          <div className="chips">
            <button type="button" className={date === today ? 'on' : ''} onClick={() => setDate(today)}>
              Сьогодні
            </button>
            <button type="button" className={date === tomorrow ? 'on' : ''} onClick={() => setDate(tomorrow)}>
              Завтра
            </button>
            <label className={`date-pick${pickerOn ? ' on' : ''}`}>
              <Calendar size={15} />
              <span>{pickerOn ? formatShort(date) : 'Інша дата'}</span>
              <input
                type="date"
                value={date}
                onChange={(e) => e.target.value && setDate(e.target.value)}
                aria-label="Обрати дату"
              />
            </label>
          </div>
          {moving && <p className="move-info">Задачу буде перенесено: {formatShort(day)} → {dateLabel}</p>}
        </div>

        <div className="sheet-actions">
          {task && (
            <button type="button" className="trash" aria-label="Видалити" onClick={onDelete}>
              <Trash size={20} />
            </button>
          )}
          <button type="submit" className="primary" disabled={!valid}>
            {moving ? 'Перенести' : task ? 'Зберегти' : 'Додати задачу'}
          </button>
        </div>
      </form>
    </>
  )
}
