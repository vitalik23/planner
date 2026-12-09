export type Task = {
  id: string
  text: string
  /** Optional longer description. */
  note?: string
  done: boolean
  createdAt: number
  /** Planned length in minutes (when no exact time is set). */
  duration?: number
  /** Exact time slot, "HH:MM". */
  start?: string
  end?: string
}

export type TasksByDay = Record<string, Task[]>

const KEY = 'planner.tasks.v1'

export function loadTasks(): TasksByDay {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as TasksByDay) : {}
  } catch {
    return {}
  }
}

export function saveTasks(data: TasksByDay) {
  // Drop empty days so storage stays small.
  const clean: TasksByDay = {}
  for (const [day, list] of Object.entries(data)) if (list.length) clean[day] = list
  localStorage.setItem(KEY, JSON.stringify(clean))
}

export function newId() {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}
