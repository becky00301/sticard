import { create } from 'zustand'
import type { CardId } from '../../cards/cards'

/** 메인 로비 작은 화면의 보기 — 오른쪽 위 토글로 바꾼다 */
export type LobbyMode = 'sticker' | 'card' | 'balloon'

export const LOBBY_MODES: LobbyMode[] = ['sticker', 'card', 'balloon']

/** 작은 화면(모듈)에서 고른 요소 — 큰 화면(본체)을 누르면 거기에 붙는다 */
export type LobbySelection =
  | { kind: 'sticker'; stickerId: string; index: number }
  | { kind: 'card'; cardId: CardId }
  | { kind: 'balloon' }

/** 큰 화면에 붙인 요소 */
export type PlacedItem = {
  key: string
  /** 큰 화면 기준 중심 좌표 (design px) */
  x: number
  y: number
  /** 붙인 뒤 두 손가락으로 키운 배율 */
  scale: number
  rotate: number
} & (
  | { kind: 'sticker'; stickerId: string }
  | { kind: 'card'; cardId: CardId }
  | { kind: 'balloon'; text: string; color: string }
)

interface LobbyState {
  mode: LobbyMode
  /** Balloon 보기에서 고른 풍선 색 */
  balloonColor: string
  /** Balloon 에 쓴 글씨 (손글씨 → 글자, 또는 키보드) */
  balloonText: string
  selected: LobbySelection | null
  placed: PlacedItem[]
  setMode(mode: LobbyMode): void
  setBalloonColor(color: string): void
  setBalloonText(text: string): void
  /** 같은 것을 다시 누르면 선택 해제 */
  toggleSelect(sel: LobbySelection): void
  clearSelection(): void
  /** 고른 요소를 큰 화면 (x, y) 에 붙이고 선택을 푼다 */
  placeSelected(x: number, y: number, rotate: number): void
  /** 붙인 요소를 옮기거나 키우거나 돌린 뒤 */
  updatePlaced(key: string, t: { x: number; y: number; scale: number; rotate: number }): void
  removePlaced(key: string): void
}

let seq = 0

export function isSameSelection(a: LobbySelection | null, b: LobbySelection | null) {
  if (!a || !b || a.kind !== b.kind) return false
  if (a.kind === 'sticker' && b.kind === 'sticker') return a.index === b.index
  if (a.kind === 'card' && b.kind === 'card') return a.cardId === b.cardId
  return true
}

/** 큰 화면에서도 같은 상태를 읽을 수 있게 스토어로 둔다 */
export const useLobby = create<LobbyState>((set, get) => ({
  mode: 'sticker',
  balloonColor: '#ff4db6',
  balloonText: '',
  selected: null,
  placed: [],
  setMode: (mode) => set({ mode, selected: null }),
  setBalloonColor: (balloonColor) => set({ balloonColor }),
  setBalloonText: (balloonText) => set({ balloonText }),
  toggleSelect: (sel) => set((s) => ({ selected: isSameSelection(s.selected, sel) ? null : sel })),
  clearSelection: () => set({ selected: null }),
  placeSelected: (x, y, rotate) => {
    const { selected, balloonText, balloonColor } = get()
    if (!selected) return
    const base = { key: `placed-${++seq}`, x, y, scale: 1, rotate }
    const item: PlacedItem =
      selected.kind === 'sticker'
        ? { ...base, kind: 'sticker', stickerId: selected.stickerId }
        : selected.kind === 'card'
          ? { ...base, kind: 'card', cardId: selected.cardId }
          : { ...base, kind: 'balloon', text: balloonText, color: balloonColor }
    set((s) => ({ placed: [...s.placed, item], selected: null }))
  },
  updatePlaced: (key, t) =>
    set((s) => ({ placed: s.placed.map((p) => (p.key === key ? { ...p, ...t } : p)) })),
  removePlaced: (key) => set((s) => ({ placed: s.placed.filter((p) => p.key !== key) })),
}))
