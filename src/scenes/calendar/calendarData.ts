import type { FigmaCrop } from '../../stickers'

/**
 * 달력뷰 — Figma 본체 1500:11731 / 모듈 1500:6327 의 값.
 * Figma 달력은 2026년 11월 1일이 목요일로 그려져 있다 (실제 달력과 다름) — 그 기준으로 다른 달도 이어서 만든다.
 */

/** 기준: 2026-11-01 = 목요일 (0 = 일요일) */
const ANCHOR = { year: 2026, month: 11, weekday: 4 }

export function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate()
}

/** 기준 달에서 몇 달 떨어졌는지에 따라 1일의 요일 */
export function firstWeekday(year: number, month: number) {
  let days = 0
  let y = ANCHOR.year
  let m = ANCHOR.month
  const target = year * 12 + month
  while (y * 12 + m < target) {
    days += daysInMonth(y, m)
    m++
    if (m > 12) {
      m = 1
      y++
    }
  }
  while (y * 12 + m > target) {
    m--
    if (m < 1) {
      m = 12
      y--
    }
    days -= daysInMonth(y, m)
  }
  return (((ANCHOR.weekday + days) % 7) + 7) % 7
}

export interface DayCell {
  year: number
  month: number
  day: number
  /** 이 달이 아닌 날 (앞뒤 달) — 흐리게 */
  outside: boolean
}

/** 그 달 달력 칸 (일요일 시작, 5줄 또는 6줄) */
export function monthCells(year: number, month: number): DayCell[] {
  const first = firstWeekday(year, month)
  const n = daysInMonth(year, month)
  const rows = Math.ceil((first + n) / 7)
  const cells: DayCell[] = []
  for (let i = 0; i < rows * 7; i++) {
    const d = new Date(year, month - 1, 1 - first + i)
    cells.push({ year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate(), outside: d.getMonth() + 1 !== month })
  }
  return cells
}

export const dayKey = (y: number, m: number, d: number) => `${y}-${m}-${d}`

/** 그날 모은 스티커 — 칸 색 + 스티커 (칸 왼쪽 위 기준 중심 좌표, Figma 크롭 그대로) */
export interface DayStamp {
  color: string
  sticker?: { id: string; crop: FigmaCrop; w: number; h: number; cx: number; cy: number; rotate?: number; opacity?: number }
}

export const DAY_STAMPS: Record<string, DayStamp> = {
  [dayKey(2026, 10, 30)]: {
    color: '#c2e9c1',
    sticker: { id: 'emotion-sleepy', crop: { tx: 0.0799, ty: 0.5399, sx: 0.1936, sy: 0.1398 }, w: 67, h: 64, cx: 44, cy: 65, opacity: 0.2 },
  },
  [dayKey(2026, 11, 3)]: {
    color: '#e4bffd',
    sticker: { id: 'emotion-puzzled', crop: { tx: 0.0507, ty: 0.7589, sx: 0.2413, sy: 0.1393 }, w: 105, h: 82, cx: 42.23, cy: 60 },
  },
  [dayKey(2026, 11, 6)]: {
    color: '#c2e9c1',
    sticker: { id: 'typo-so-hyped', crop: { tx: 0.2638, ty: 0.0729, sx: 0.2412, sy: 0.1884 }, w: 87, h: 68, cx: 42.03, cy: 67 },
  },
  [dayKey(2026, 11, 9)]: {
    color: '#f3eff1',
    sticker: { id: 'emotion-dizzy', crop: { tx: 0.3976, ty: 0.5389, sx: 0.1936, sy: 0.1398 }, w: 87, h: 84, cx: 38.93, cy: 66 },
  },
  [dayKey(2026, 11, 11)]: {
    color: '#f9dbbb',
    sticker: { id: 'emotion-angry', crop: { tx: 0.3804, ty: 0.3163, sx: 0.2413, sy: 0.1569 }, w: 101, h: 87, cx: 45.53, cy: 64.5 },
  },
  [dayKey(2026, 11, 13)]: {
    color: '#e4bffd',
    sticker: { id: 'emotion-feeling-blue', crop: { tx: 0.0526, ty: 0.3163, sx: 0.2413, sy: 0.1569 }, w: 101, h: 88, cx: 42.03, cy: 65 },
  },
  [dayKey(2026, 11, 15)]: {
    color: '#fed87c',
    sticker: { id: 'emotion-finally', crop: { tx: 0.6948, ty: 0.7703, sx: 0.2413, sy: 0.1221 }, w: 110.29, h: 74.41, cx: 40.14, cy: 65.45, rotate: 8.09 },
  },
  [dayKey(2026, 11, 18)]: {
    color: '#ffd5ee',
    sticker: { id: 'emotion-cheer', crop: { tx: 0.377, ty: 0.7527, sx: 0.2413, sy: 0.1455 }, w: 110.29, h: 88.69, cx: 46.81, cy: 55.69, rotate: 8.09 },
  },
  [dayKey(2026, 11, 19)]: {
    color: '#46c8ff',
    sticker: { id: 'emotion-oops', crop: { tx: 0.6998, ty: 0.5454, sx: 0.2413, sy: 0.1393 }, w: 98.22, h: 75.61, cx: 43.02, cy: 66.88, rotate: -15 },
  },
  // Figma 에서 23일만 진한 회색 칸
  [dayKey(2026, 11, 23)]: { color: '#d0c9cd' },
}

/** 칸 배치: 왼쪽 위 (10, 47), 칸 81.7 × 113, 가로 간격 89.7, 세로 간격 119 (5줄일 때) */
export const GRID = { x: 10, y: 47, w: 81.7, stepX: 89.7, height: 589, gapY: 6 }

/** 요일 글자 가운데 x (Figma) */
export const WEEK_LABELS: [string, number][] = [
  ['S', 51.5],
  ['M', 143],
  ['T', 230.5],
  ['W', 319.5],
  ['T', 410.5],
  ['F', 502.5],
  ['S', 589.5],
]
