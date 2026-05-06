import { getPrefs } from '../store/index'

let intervalId: ReturnType<typeof setInterval> | null = null
let onRefreshCallback: (() => void) | null = null

export function startScheduler(onRefresh: () => void): void {
  onRefreshCallback = onRefresh
  reschedule()
}

export function stopScheduler(): void {
  if (intervalId !== null) {
    clearInterval(intervalId)
    intervalId = null
  }
}

export function reschedule(): void {
  stopScheduler()
  const prefs = getPrefs()
  const intervalMs = prefs.refreshIntervalMs

  intervalId = setInterval(() => {
    onRefreshCallback?.()
  }, intervalMs)
}
