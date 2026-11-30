import { create } from 'zustand'

/** 지금 보는 달 — 작은 화면(화살표)과 큰 화면(달력)이 함께 쓴다 */
interface CalendarState {
  year: number
  month: number
  /** 1 = 다음 달로, -1 = 이전 달로 (넘김 방향) */
  dir: 1 | -1
  shift(delta: 1 | -1): void
}

export const useCalendar = create<CalendarState>((set) => ({
  year: 2026,
  month: 11,
  dir: 1,
  shift: (delta) =>
    set((s) => {
      let m = s.month + delta
      let y = s.year
      if (m < 1) {
        m = 12
        y--
      } else if (m > 12) {
        m = 1
        y++
      }
      return { year: y, month: m, dir: delta }
    }),
}))
