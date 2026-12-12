import type { ScanResult } from './types'

const HISTORY_KEY = 'sentinel-history'
const SETTINGS_KEY = 'sentinel-settings'

export function getHistory(): ScanResult[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
  } catch {
    return []
  }
}

export function saveScan(result: ScanResult) {
  if (getSetting<boolean>('historyEnabled', true) === false) return
  const history = getHistory()
  localStorage.setItem(HISTORY_KEY, JSON.stringify([result, ...history].slice(0, 250)))
}

export function deleteScan(id: string) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(getHistory().filter((item) => item.id !== id)))
}

export function clearHistory() {
  localStorage.removeItem(HISTORY_KEY)
}

export function getSetting<T>(key: string, fallback: T): T {
  try {
    const settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')
    return settings[key] ?? fallback
  } catch {
    return fallback
  }
}

export function setSetting(key: string, value: unknown) {
  const settings = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...settings, [key]: value }))
}
